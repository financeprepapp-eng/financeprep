# FinancePrep

Gamified, Duolingo-style mobile app for high finance: Investment Banking, Private Equity and Quant.

Stack: Expo (React Native, Expo Router, TypeScript), Supabase (Auth, Postgres, Edge Functions), RevenueCat.

## Run it

```bash
cp .env.example .env      # fill in the Supabase publishable key
npm install
npx expo start            # scan the QR code with Expo Go
npm run typecheck
npm test                  # unit tests (progress, streaks, unlocking, grading, sync merge)
npm run validate-content  # checks lesson data
npm run test:db           # applies migrations to a local Postgres and tests RLS
```

CI runs all of these on every pull request.

## Layout

| Path | What |
|---|---|
| `src/app/` | Screens (Expo Router). `(tabs)/` holds Learn, Interview, Profile. |
| `src/content/` | Lesson content as typed data. `paths.ts` defines paths and branches, `units/` the lessons. |
| `src/store/progress.ts` | XP, streaks and lesson progress. Stored on the device, synced to Supabase when signed in. |
| `src/lib/` | Supabase client, auth, sync, premium status. |
| `src/components/` | UI kit and exercise types (multiple choice, number, match pairs, order steps). |
| `supabase/migrations/` | Database schema with Row Level Security. |
| `supabase/functions/` | Edge Functions (AI recruiter, RevenueCat webhook). |

## Database

Apply the schema to the Supabase project with the Supabase CLI:

```bash
npx supabase link --project-ref cfinuqlkpcamomwruxkk
npx supabase db push
```

Email links (sign-up confirmation, password reset) open the app at `auth/callback`. In Supabase > Authentication > URL Configuration, add `financeprep://**` and, for Expo Go, `exp://**` to Redirect URLs.

Never put the `service_role` key in the app or in `.env`. It is only used inside Edge Functions as a Supabase secret.

## Website and waitlist

`website/src/` holds the page (English text, `translations.json` for the other languages), `website/static/` images and fonts. `npm run build:website` writes the finished site with the legal pages to `website/dist/`. The waitlist form uses the two `EXPO_PUBLIC_SUPABASE_*` values from `.env`; without the key it stays a preview that stores nothing. Going live and exporting the emails (German): [docs/Waitlist.md](docs/Waitlist.md).

## AI recruiter (Edge Function)

`supabase/functions/recruiter` runs the mock interviews on Claude Sonnet 5.5 and logs tokens and cost to `ai_usage`.

```bash
npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...   # set a spend limit on the Anthropic account
npx supabase functions deploy recruiter
npx supabase functions deploy delete-account
```

Limits (in `index.ts`): 8 answers per interview, 1 interview per month on free, 20 on premium.

## Subscriptions (RevenueCat)

Step-by-step setup and test plan (German): [docs/Payments.md](docs/Payments.md).

- Dashboard: entitlement id `FinancePrep` (exact spelling), product `financeprep_ib_sprint_4w` (App Store non-renewing subscription) attached to it and added to a package of the current offering. RevenueCat reports it as lifetime; app and webhook end access 28 days after the purchase.
- Restore behavior in RevenueCat: "Keep with original App User ID", because every buyer has an account. With "Transfer" the sprint moves to the account that restores it.
- App: set `EXPO_PUBLIC_REVENUECAT_IOS_KEY` (`appl_...`) / `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (`goog_...`) in `.env` and, because `.env` is not uploaded, as EAS environment variables together with the two `EXPO_PUBLIC_SUPABASE_*` values. Real purchases need a development build or TestFlight. A Test Store key (`test_...`) crashes release builds, so the app ignores it there and the paywall shows no price.
- TestFlight purchases are sandbox purchases (free of charge). The server ignores them unless `REVENUECAT_ALLOW_SANDBOX` or `REVENUECAT_SANDBOX_USERS` allows them.
- Webhook: `npx supabase secrets set REVENUECAT_WEBHOOK_AUTH=...` then `npx supabase functions deploy revenuecat-webhook --no-verify-jwt`, and add the URL plus the same Authorization value in RevenueCat.

- Purchase sync: `sync-purchases` checks the caller's sprint at RevenueCat (needs `REVENUECAT_SECRET_KEY`, v1). The app calls it after a purchase or restore, and when an interview hits the free limit although the store shows a paid sprint. It only unlocks; refunds come through the webhook.

## Builds (EAS)

`eas.json` has four profiles: `development` (dev client, needed for real purchases), `preview` (internal testers, installed by link), `testflight` (store build for TestFlight only; no free-lesson limit while RevenueCat is not set up) and `production` (stores).

```bash
npx eas-cli@latest build --platform ios --profile testflight --auto-submit
```

Every build needs `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as EAS environment variables; `scripts/check-build-env.mjs` stops the build without them. Full steps (German): [docs/TestFlight.md](docs/TestFlight.md).
