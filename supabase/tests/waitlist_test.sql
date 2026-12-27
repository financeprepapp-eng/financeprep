-- Run after stub.sql and the migrations. Fails (raises) if the waitlist leaks or its limits do not hold.
\set ON_ERROR_STOP on
create function pg_temp.expect(got text, want text, what text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception '%: got %, expected %', what, got, want; end if;
end $$;
create function pg_temp.join_as(headers text, email text, lang text default 'de', consent text default '2026-12-27', website text default '')
returns text language plpgsql as $$
begin
  perform set_config('request.headers', headers, true);
  return public.waitlist_join(email, lang, consent, website);
end $$;

set role anon;
-- Anonymous visitors: no direct access of any kind.
do $$
declare s text;
begin
  foreach s in array array[
    'select * from public.waitlist', 'select * from public.waitlist_attempts',
    'insert into public.waitlist (email, language, consent_version) values (''x@y.ch'', ''de'', ''2026-12-27'')',
    'update public.waitlist set language = ''de''', 'delete from public.waitlist',
    'select public.waitlist_caller_ip()'
  ] loop
    begin
      execute s;
      raise exception 'anon could run: %', s;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

select pg_temp.expect(pg_temp.join_as('{"cf-connecting-ip":"1.1.1.1"}', ' Anna@Test.dev '), 'ok', 'new email');
select pg_temp.expect(pg_temp.join_as('{"cf-connecting-ip":"1.1.1.1"}', 'anna@test.DEV', 'fr'), 'ok', 'same answer for a known email');
select pg_temp.expect(pg_temp.join_as('{"cf-connecting-ip":"1.1.1.1"}', 'o''neil+x@sub.test.dev', 'xx'), 'ok', 'apostrophe, tag, unknown language');
select pg_temp.expect(pg_temp.join_as('{"cf-connecting-ip":"1.1.1.1"}', e, 'de'), 'invalid', e)
from unnest(array[null, '', 'a', 'a@b', '@b.ch', 'a b@c.ch', '=1+1@c.ch', 'a@b..ch', 'a@-b.ch', E'a@b.ch\nx@y.ch', repeat('a', 65) || '@b.ch']) e;
select pg_temp.expect(pg_temp.join_as('{"cf-connecting-ip":"1.1.1.2"}', 'no@test.dev', 'de', null), 'consent', 'no consent');
select pg_temp.expect(pg_temp.join_as('{"cf-connecting-ip":"1.1.1.2"}', 'bot@test.dev', 'de', '2026-12-27', 'http://spam'), 'ok', 'bot sees ok');

-- 20 per address; a faked x-forwarded-for entry in front does not help, IPv6 counts per /64.
select pg_temp.expect(pg_temp.join_as(format('{"x-forwarded-for":"9.9.9.%s, 2.2.2.2"}', i), format('f%s@test.dev', i)), case when i <= 20 then 'ok' else 'slow' end, 'faked header ' || i)
from generate_series(1, 25) i;
select pg_temp.expect(pg_temp.join_as(format('{"cf-connecting-ip":"2001:db8::%s"}', i), format('v%s@test.dev', i)), case when i <= 20 then 'ok' else 'slow' end, 'ipv6 ' || i)
from generate_series(1, 25) i;
select pg_temp.expect(pg_temp.join_as('not json', 'j@test.dev'), 'ok', 'broken headers');
reset role;

-- Logged-in app users cannot use or read it either.
set role authenticated;
do $$ begin
  begin perform public.waitlist_join('u@test.dev', 'de', '2026-12-27'); raise exception 'authenticated could join';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.waitlist; raise exception 'authenticated could read';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

select pg_temp.expect((select string_agg(email || ':' || language, ',' order by email) from public.waitlist where email !~ '^[fvj]\d*@'), 'anna@test.dev:de,o''neil+x@sub.test.dev:en', 'stored rows');
select pg_temp.expect((select count(*)::text from public.waitlist), '43', 'number of rows');

-- Old attempts are deleted and the address is free again after an hour.
update public.waitlist_attempts set created_at = now() - interval '61 minutes';
set role anon;
select pg_temp.expect(pg_temp.join_as('{"cf-connecting-ip":"2.2.2.2"}', 'later@test.dev'), 'ok', 'after an hour');
reset role;
select pg_temp.expect((select count(*)::text from public.waitlist_attempts), '1', 'old attempts deleted');

-- The whole list takes at most 2000 new entries per hour.
insert into public.waitlist (email, language, consent_version) select format('m%s@test.dev', i), 'en', '2026-12-27' from generate_series(1, 2000) i;
set role anon;
select pg_temp.expect(pg_temp.join_as('{"cf-connecting-ip":"3.3.3.3"}', 'full@test.dev'), 'slow', 'list limit');
reset role;
delete from public.waitlist;
delete from public.waitlist_attempts;
