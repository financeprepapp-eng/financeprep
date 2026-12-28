#!/usr/bin/env bash
# Fires the limit functions from many connections at the same moment and checks that the limits
# hold exactly (security test 2026-12-26, finding K1). Usage: race_test.sh <database url>
set -euo pipefail
URL="$1"
N="${RACE_CLIENTS:-60}"
q() { psql "$URL" -qAt -v ON_ERROR_STOP=1 -c "$1"; }
# Runs one statement on N connections in parallel and prints how often it returned "$2".
race() {
  seq "$N" | xargs -P "$N" -I{} psql "$URL" -qAt -v ON_ERROR_STOP=1 -c "set role service_role; $1" | grep -cx "$2" || true
}
expect() { if [ "$2" != "$3" ]; then echo "FAIL: $1: got $2, expected $3"; exit 1; fi; echo "ok: $1 ($2 of $N)"; }

U=bbbbbbbb-0000-0000-0000-000000000001
q "insert into auth.users (id, email) values ('$U', 'race@test.dev')"
for i in $(seq 1 "$N"); do printf "('cccccccc-0000-0000-0000-%012d', 'race%s@test.dev')\n" "$i" "$i"; done | paste -sd, | sed 's/^/insert into auth.users (id, email) values /' | psql "$URL" -q -v ON_ERROR_STOP=1
q "delete from public.ai_budget_daily"

got=$(race "select status from public.interview_start_session('$U', 'v1', 'ib', null, null, 'text', 'English', 1, null, null, null, null)" ok)
expect "parallel starts of a free user" "$got" 1
expect "sessions created" "$(q "select count(*) from public.interview_sessions where user_id = '$U'")" 1

S=$(q "select id from public.interview_sessions where user_id = '$U'")
got=$(race "select public.interview_lock_session('$S', '$U', 60)" t)
expect "parallel replies holding one session" "$got" 1

got=$(race "select status from public.ai_reserve_call('$U', '$S', 'recruiter', 0.08, 6, 150, 1.5, 1000, 100000, 1000)" ok)
expect "parallel model calls of one user in a minute" "$got" 6
expect "ledger rows" "$(q "select count(*) from public.ai_usage where user_id = '$U'")" 6

# 60 different users at once against an app-wide budget that has room for 5 more calls.
q "delete from public.ai_budget_daily"
got=$(seq "$N" | xargs -P "$N" -I{} bash -c 'psql "$0" -qAt -v ON_ERROR_STOP=1 -c "set role service_role; select status from public.ai_reserve_call(format('"'"'cccccccc-0000-0000-0000-%s'"'"', lpad('"'"'{}'"'"', 12, '"'"'0'"'"'))::uuid, null, '"'"'recruiter'"'"', 0.08, 6, 150, 1.5, 0.4, 100000, 1000)"' "$URL" | grep -cx ok || true)
expect "parallel calls of many users against the app-wide budget" "$got" 5
expect "app-wide budget booked" "$(q "select cost_usd from public.ai_budget_daily")" 0.400000

# 60 accounts that all hold the same purchase start at once: the sprint still gives 5 mocks in total.
T0=$(q "select now() - interval '1 hour'")
q "update public.profiles set is_premium = true, plan = 'sprint', sprint_started_at = '$T0', sprint_key = 'race:1' where id::text like 'cccccccc-%'"
got=$(seq "$N" | xargs -P "$N" -I{} bash -c 'psql "$0" -qAt -v ON_ERROR_STOP=1 -c "set role service_role; select status from public.interview_start_session(format('"'"'cccccccc-0000-0000-0000-%s'"'"', lpad('"'"'{}'"'"', 12, '"'"'0'"'"'))::uuid, '"'"'v1'"'"', '"'"'ib'"'"', null, null, '"'"'text'"'"', '"'"'English'"'"', 5, '"'"'$1'"'"', null, null, null)"' "$URL" "$T0" | grep -cx ok || true)
expect "parallel starts of many accounts on one purchase" "$got" 5
expect "purchase ledger" "$(q "select mocks_used from public.sprint_usage where sprint_key = 'race:1'")" 5

# Arena: one attempt per week, one stored question and one counted answer, however many phones ask.
q "update public.profiles set age_confirmed_at = now() where id = '$U'"
q "insert into public.arena_players (user_id, name) values ('$U', 'Race Fox 1')"
race "select status from public.arena_start('$U', 'ib', array_fill('t'::text, array[10]))" ok >/dev/null
expect "arena attempts after parallel starts" "$(q "select count(*) from public.arena_attempts where user_id = '$U'")" 1
A=$(q "select id from public.arena_attempts where user_id = '$U'")
Q='{"template":"t","prompt":"p","options":["a","b","c","d"],"answer":0,"why":"w"}'
race "select public.arena_next('$U', '$A', '$Q') ->> 'idx'" 0 >/dev/null
expect "arena questions after parallel requests" "$(q "select count(*) from public.arena_questions where attempt_id = '$A'")" 1
seq "$N" | xargs -P "$N" -I{} psql "$URL" -qAt -v ON_ERROR_STOP=1 -c "set role service_role; select public.arena_answer('$U', '$A', 0, {} % 4)" >/dev/null
expect "parallel answers give one result" "$(q "select (points = -50 and choice > 0) or (points > 100 and choice = 0) from public.arena_questions where attempt_id = '$A'")" t
# Waitlist: one address stays at 20 attempts per hour and one email is stored once.
got=$(seq "$N" | xargs -P "$N" -I{} psql "$URL" -qAt -v ON_ERROR_STOP=1 -c "set role anon; select public.waitlist_join('same@test.dev', 'de', '2026-12-27')" | grep -cx ok || true)
expect "parallel waitlist sign-ups from one address" "$got" 20
expect "waitlist rows" "$(q "select count(*) from public.waitlist")" 1
echo "Race tests passed"
