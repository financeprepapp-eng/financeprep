# CLAUDE.md

FinancePrep: gamified Duolingo-style mobile app for high finance. MVP paths: Investment Banking, Private Equity, Quant (with role branches).

## Source of truth
Product, design and architecture docs live in the Obsidian vault, not in this repo. Read before larger changes:
- Plan: `<vault>/00-START-HERE/Project-Plan.md`
- Architecture: `<vault>/02-Architecture/`
- Decisions: `<vault>/06-Decisions/Decision-Log.md`
- Status: `<vault>/07-Status/Current-Status.md`

Replace `<vault>` with the vault path on your machine (or add the vault as a git submodule / sibling folder).

## Stack
React Native (Expo), Supabase (Auth, Postgres, Edge Functions), RevenueCat.

## Design
The look is "the tower". Read `DESIGN.md` before touching a screen.

## Rules
- Stay inside the MVP scope in the plan. New ideas go to the vault backlog, not into code.
- Never put API keys in the app. AI calls go through Supabase Edge Functions.
- Row Level Security on every user table.
- Lesson content is data, not hard-coded.
- Log AI usage and cost per call.
- When a decision is made, add a line to the decision log.

## Code conventions
- Screens live in `src/app/` (Expo Router). Non-route code stays outside `src/app/`.
- Lesson content goes in `src/content/units/` as typed data. Mark unreviewed units with `draft: true`.
- Run `npm run typecheck` before every commit.
- In the cloud sandbox, the Expo API is blocked: prefix Expo CLI commands with `EXPO_OFFLINE=1`.
