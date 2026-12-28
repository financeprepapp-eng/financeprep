# Reports of AI answers

Learners can flag every answer of the AI interviewer and the AI feedback ("Report AI answer").
Google Play asks for this in apps with AI-generated content.

## What is stored
Table `ai_reports`: the account, the session, which answer (or the feedback), the reason
(`wrong`, `harmful`, `other`) and an optional note of up to 500 characters. The text of the answer
is not copied. Reports are deleted together with the session or the account, and they are part of
"Download my data". At most 30 reports per account and day.

The privacy policy must mention this (purpose: reviewing AI answers, legal basis, deletion with
the account).

## Going live
1. Apply the migration `supabase/migrations/20261229120000_ai_reports.sql` (`npx supabase db push`).
   Until then the form shows "Could not send the report".
2. Nothing to deploy for Edge Functions.

## Reading reports
In the Supabase dashboard, SQL editor:

```sql
select * from public.ai_report_review limit 100;
```

The view shows the reason, the note and the reported text, newest first. Only the dashboard and
the service role can read it. Look at new reports at least once a week, and right away when the
reason is `harmful`.

## Checking after an update
`npm run test:db` (limits, access rules, deletion) and `npm test` (`tests/legal-gaps.test.ts`).
