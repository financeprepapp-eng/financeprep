#!/usr/bin/env bash
# Applies all migrations to a fresh local Postgres database and runs the RLS tests.
# Needs psql and a Postgres server. Uses $DATABASE_URL (default: postgres://postgres@localhost/postgres).
set -euo pipefail
cd "$(dirname "$0")/../.."
URL="${DATABASE_URL:-postgres://postgres@localhost/postgres}"
psql "$URL" -q -c 'drop database if exists fp_migration_test' -c 'create database fp_migration_test'
TEST_URL="${URL%/*}/fp_migration_test"
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/stub.sql
for f in supabase/migrations/*.sql; do psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f "$f"; done
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/limits_test.sql
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/arena_test.sql
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/waitlist_test.sql
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/ai_reports_test.sql
bash supabase/tests/race_test.sh "$TEST_URL"
