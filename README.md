# FinancePrep

Gamified, Duolingo-style mobile app for high finance: Investment Banking, Private Equity and Quant.

Stack: Expo (React Native, Expo Router, TypeScript), Supabase (Auth, Postgres, Edge Functions), RevenueCat.

## Run it

```bash
cp .env.example .env      # fill in the Supabase publishable key
npm install
npx expo start            # scan the QR code with Expo Go
npm run typecheck
```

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

Never put the `service_role` key in the app or in `.env`. It is only used inside Edge Functions as a Supabase secret.
