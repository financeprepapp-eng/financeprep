-- Waitlist of the website (Livio, 2026-12-27): visitors leave their email to hear about the launch.
--
-- The website calls waitlist_join() with the public key. That function is the only way in:
-- anonymous visitors can add an address through it but can never read, change or delete one, and
-- they get the same answer for a new and a known address, so nobody can test who is on the list.

create table public.waitlist (
  -- Always lower case, so one mailbox cannot be listed twice with different spelling.
  email text primary key check (email = lower(email) and length(email) <= 254),
  -- Language of the page at sign-up: the language of the consent text and of the launch email.
  language text not null check (language in ('en', 'de', 'fr', 'it', 'es', 'pt', 'ru', 'zh')),
  -- Proof of consent: which version of the text was ticked, and when (created_at).
  consent_version text not null check (consent_version ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at timestamptz not null default now()
);
create index waitlist_created_at on public.waitlist (created_at);

-- Attempts of the last hour, only to slow down spam. Older rows go with the next sign-up.
create table public.waitlist_attempts (
  ip inet not null,
  created_at timestamptz not null default now()
);
create index waitlist_attempts_ip on public.waitlist_attempts (ip, created_at);
create index waitlist_attempts_created_at on public.waitlist_attempts (created_at);

-- RLS on with no policy, and no table rights: only the dashboard and the service role get in.
alter table public.waitlist enable row level security;
alter table public.waitlist_attempts enable row level security;
revoke all on public.waitlist, public.waitlist_attempts from public, anon, authenticated;

-- Address of the caller. Cloudflare sets cf-connecting-ip itself. In x-forwarded-for a caller can
-- write anything in front, only the last entry is added by the proxy. IPv6 counts per /64,
-- because one connection owns that whole range.
create function public.waitlist_caller_ip() returns inet
language plpgsql stable set search_path = '' as $$
declare
  v_headers json;
  v_ip inet;
begin
  v_headers := nullif(current_setting('request.headers', true), '')::json;
  v_ip := trim(coalesce(
    nullif(v_headers ->> 'cf-connecting-ip', ''),
    split_part(v_headers ->> 'x-forwarded-for', ',', -1)
  ))::inet;
  return coalesce(case when family(v_ip) = 6 then network(set_masklen(v_ip, 64)) else v_ip end, '0.0.0.0');
exception when others then
  return '0.0.0.0';
end;
$$;

-- Returns 'ok', 'invalid' (email), 'consent' (missing) or 'slow' (too many attempts).
-- p_website is a field people do not see. Bots fill it in; they get 'ok' and nothing is stored.
create function public.waitlist_join(p_email text, p_language text, p_consent_version text, p_website text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare
  c_per_ip constant integer := 20;     -- attempts per address and hour (a school shares one address)
  c_total constant integer := 2000;    -- new entries per hour for the whole list
  v_email text := lower(trim(p_email));
  v_ip inet := public.waitlist_caller_ip();
begin
  if coalesce(p_website, '') <> '' then return 'ok'; end if;

  -- One at a time per address, so parallel requests cannot slip past the limit.
  perform pg_advisory_xact_lock(hashtextextended('waitlist:' || v_ip::text, 0));
  delete from public.waitlist_attempts a where a.ctid = any (array(
    select o.ctid from public.waitlist_attempts o
    where o.created_at < now() - interval '1 hour' for update skip locked
  ));
  if (select count(*) from public.waitlist_attempts a where a.ip = v_ip) >= c_per_ip
    or (select count(*) from public.waitlist w where w.created_at > now() - interval '1 hour') >= c_total then
    return 'slow';
  end if;
  insert into public.waitlist_attempts (ip) values (v_ip);

  -- The first character must be a letter or digit, so no entry can act as a formula in Excel.
  if v_email is null or length(v_email) > 254
    or v_email !~ '^[a-z0-9][a-z0-9._%+''-]{0,63}@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$' then
    return 'invalid';
  end if;
  if p_consent_version is null or p_consent_version !~ '^\d{4}-\d{2}-\d{2}$' then return 'consent'; end if;

  insert into public.waitlist (email, language, consent_version)
  values (
    v_email,
    case when p_language in ('en', 'de', 'fr', 'it', 'es', 'pt', 'ru', 'zh') then p_language else 'en' end,
    p_consent_version
  )
  on conflict (email) do nothing;
  return 'ok';
end;
$$;

revoke all on function public.waitlist_caller_ip() from public, anon, authenticated;
revoke all on function public.waitlist_join(text, text, text, text) from public, anon, authenticated;
grant execute on function public.waitlist_join(text, text, text, text) to anon;
