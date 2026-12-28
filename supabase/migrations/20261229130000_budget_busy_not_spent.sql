-- Stress test 2026-12-28: 200 free accounts starting at the same moment filled the free part of
-- the daily AI budget with estimates alone, and 75 of them were told to come back tomorrow
-- although there was room again seconds later. A refusal now says how long to wait:
-- retry_after 20 when only running calls fill the budget, until midnight (at least 60) when it is spent.

create index ai_usage_reserved_idx on public.ai_usage (created_at) where status = 'reserved';

create or replace function public.ai_reserve_call(
  p_user uuid,
  p_session uuid,
  p_feature text,
  p_reserve_usd numeric,
  p_per_minute integer,
  p_per_day integer,
  p_user_cost_day numeric,
  p_global_cost_day numeric,
  p_global_calls_day integer,
  p_global_free_cost_day numeric
) returns table (status text, call_id bigint, retry_after integer)
language plpgsql set search_path = '' as $$
declare
  v_minute integer;
  v_day integer;
  v_cost numeric;
  v_today date := (now() at time zone 'utc')::date;
  v_calls integer;
  v_spent numeric;
  v_free_spent numeric;
  v_free boolean;
  v_id bigint;
  v_pending numeric;
  v_pending_free numeric;
begin
  -- A missing limit must never mean "no limit".
  if p_user is null or p_feature is null or p_reserve_usd is null or p_reserve_usd < 0
    or p_per_minute is null or p_per_day is null or p_user_cost_day is null
    or p_global_cost_day is null or p_global_calls_day is null or p_global_free_cost_day is null then
    raise exception 'ai_reserve_call: missing argument';
  end if;

  perform public.ai_lock_user(p_user);

  select
    count(*) filter (where u.created_at > now() - interval '1 minute'),
    count(*),
    coalesce(sum(u.cost_usd), 0)
  into v_minute, v_day, v_cost
  from public.ai_usage u
  where u.user_id = p_user and u.created_at > now() - interval '1 day';

  if v_minute >= p_per_minute then
    return query select 'rate_minute'::text, null::bigint, 60;
    return;
  end if;
  if v_day >= p_per_day then
    return query select 'rate_day'::text, null::bigint, 3600;
    return;
  end if;
  if v_cost >= p_user_cost_day then
    return query select 'cost_day'::text, null::bigint, 3600;
    return;
  end if;

  -- An account counts as paying while its access runs. Anything else, also a missing profile, is free.
  v_free := not exists (
    select 1 from public.profiles p
    where p.id = p_user and p.is_premium and (p.premium_until is null or p.premium_until > now())
  );

  -- The row lock on today's budget row makes the app-wide check exact across all users.
  insert into public.ai_budget_daily (day) values (v_today) on conflict (day) do nothing;
  select b.calls, b.cost_usd, b.free_cost_usd into v_calls, v_spent, v_free_spent
  from public.ai_budget_daily b where b.day = v_today for update;
  if v_calls >= p_global_calls_day or v_spent + p_reserve_usd > p_global_cost_day
    or (v_free and v_free_spent + p_reserve_usd > p_global_free_cost_day) then
    -- Calls that are still running hold their (high) estimate. If the budget would have room
    -- without them, it is only full for a moment: the caller is told to come back shortly, not
    -- tomorrow. Estimates older than five minutes belong to calls that never reported back.
    select coalesce(sum(u.cost_usd), 0), coalesce(sum(u.cost_usd) filter (where u.free_tier), 0)
    into v_pending, v_pending_free
    from public.ai_usage u
    where u.status = 'reserved' and u.created_at > now() - interval '5 minutes';
    if v_calls < p_global_calls_day and v_spent - v_pending + p_reserve_usd <= p_global_cost_day
      and (not v_free or v_free_spent - v_pending_free + p_reserve_usd <= p_global_free_cost_day) then
      return query select 'global_budget'::text, null::bigint, 20;
      return;
    end if;
    return query select 'global_budget'::text, null::bigint,
      greatest(60, extract(epoch from ((v_today + 1)::timestamp - (now() at time zone 'utc')))::integer);
    return;
  end if;
  update public.ai_budget_daily b set
    calls = b.calls + 1,
    cost_usd = b.cost_usd + p_reserve_usd,
    free_cost_usd = b.free_cost_usd + case when v_free then p_reserve_usd else 0 end
  where b.day = v_today;

  insert into public.ai_usage (user_id, feature, model, cost_usd, session_id, status, free_tier)
  values (p_user, p_feature, 'pending', p_reserve_usd, p_session, 'reserved', v_free)
  returning id into v_id;
  return query select 'ok'::text, v_id, 0;
end;
$$;
