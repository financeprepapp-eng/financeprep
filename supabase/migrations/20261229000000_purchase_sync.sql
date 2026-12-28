-- Purchase sync (Edge Function `sync-purchases`): a paid sprint whose webhook was delayed or lost
-- can be claimed by the app. This column limits how often one account may ask RevenueCat.
-- Server only: it is not part of the column grant on profiles.
alter table public.profiles add column purchase_checked_at timestamptz;

-- True when this account may ask now; books the check in the same statement, so parallel calls
-- can't all pass.
create function public.claim_purchase_check(p_user uuid, p_cooldown_seconds integer) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.profiles p set purchase_checked_at = now()
  where p.id = p_user
    and (p.purchase_checked_at is null or p.purchase_checked_at < now() - make_interval(secs => p_cooldown_seconds));
  return found;
end;
$$;
revoke all on function public.claim_purchase_check(uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_purchase_check(uuid, integer) to service_role;
