// Usage limits. Pure functions over counts the store provides, so they are easy to test.
// The numbers are starting points; tune them with real usage data from ai_usage.

import type { InterviewLength } from './types.ts';

export const LIMITS = {
  /** Model calls one user may trigger per minute and per day (all interview actions). */
  callsPerMinute: 6,
  callsPerDay: 150,
  /** Hard cap on what one user may cost per day, in USD. Stops runaway loops and abuse. */
  costPerDayUsd: 1.5,
  /** Tokens (input + output, as logged) one session may use before it is closed and graded. */
  tokensPerSession: 400_000,
  /** Sessions one user may have open at the same time. */
  activeSessions: 2,
  /** A session left alone this long is closed by the next request. */
  sessionIdleMinutes: 90,
  /** How long one reply or finish may hold a session before a second request is let in. */
  sessionLockSeconds: 240,
} as const;

/**
 * Cost booked for a call before it runs (USD), by task. Roughly the most a call can cost with
 * the default models: full output budget plus a long transcript. Replaced by the real cost after
 * the call; while it runs, the estimate counts against the user's and the app's daily limits.
 */
export const RESERVE_USD: Record<string, number> = {
  interviewer: 0.08,
  grader: 0.15,
  screen: 0.01,
};
export const DEFAULT_RESERVE_USD = 0.15;
/**
 * A budget refusal with a wait up to this many seconds means "full for a moment" (running calls
 * hold their estimates), not "spent for today". The database sends 20 for the first, 60 or more for the second.
 */
export const BUDGET_BUSY_MAX_SEC = 30;

/**
 * Limits for the whole app per UTC day, across all users. The last line of defense when many
 * accounts are used to run up the bill. Set with the secrets AI_GLOBAL_COST_PER_DAY_USD and
 * AI_GLOBAL_CALLS_PER_DAY; a missing or invalid value falls back to the default, never to "no limit".
 */
export const GLOBAL_DEFAULTS = { costPerDayUsd: 20, callsPerDay: 5000, freeCostPerDayUsd: 10 } as const;
/**
 * freeCostPerDayUsd: what all accounts without paid access may spend together per day. The rest
 * of the budget is kept for paying users, so free accounts cannot use up the day for them.
 * Secret AI_GLOBAL_FREE_COST_PER_DAY_USD; default half of the daily budget, never more than it.
 */
export type GlobalLimits = { costPerDayUsd: number; callsPerDay: number; freeCostPerDayUsd: number };

export function globalLimits(env: (name: string) => string | undefined): GlobalLimits {
  const num = (name: string, fallback: number) => {
    const raw = env(name)?.trim();
    const v = raw ? Number(raw) : NaN;
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  };
  const costPerDayUsd = num('AI_GLOBAL_COST_PER_DAY_USD', GLOBAL_DEFAULTS.costPerDayUsd);
  return {
    costPerDayUsd,
    callsPerDay: Math.floor(num('AI_GLOBAL_CALLS_PER_DAY', GLOBAL_DEFAULTS.callsPerDay)),
    freeCostPerDayUsd: Math.min(num('AI_GLOBAL_FREE_COST_PER_DAY_USD', costPerDayUsd / 2), costPerDayUsd),
  };
}

export type RateState = { callsLastMinute: number; callsLastDay: number; costLastDayUsd: number };

export type RateDecision = { ok: true } | { ok: false; code: 'rate_minute' | 'rate_day' | 'cost_day' | 'global_budget'; retryAfterSec: number };

export function checkRate(state: RateState, limits: typeof LIMITS = LIMITS): RateDecision {
  if (state.callsLastMinute >= limits.callsPerMinute) return { ok: false, code: 'rate_minute', retryAfterSec: 60 };
  if (state.callsLastDay >= limits.callsPerDay) return { ok: false, code: 'rate_day', retryAfterSec: 3600 };
  if (state.costLastDayUsd >= limits.costPerDayUsd) return { ok: false, code: 'cost_day', retryAfterSec: 3600 };
  return { ok: true };
}

// --- Mock quota (how many interviews a plan includes) -----------------------------------------
// Keep in sync with src/config/offer.ts and supabase/functions/recruiter/index.ts.

export const OFFER = {
  mode: 'sprint' as 'sprint' | 'tiers',
  sprintMocks: 5,
  freeMocks: 1,
  sessionsPerMonth: { free: 1, premium: 20 },
};

/** What the user has bought. */
export type PlanAccess = {
  premium: boolean;
  plan: string | null;
  sprintStartedAt: string | null;
};

export type Access = PlanAccess & {
  /** The account has a stored confirmation that the user is 16 or older (profiles.age_confirmed_at). */
  ageConfirmed: boolean;
};

export type QuotaWindow = { limit: number; since: string | null };

/** The plan's mock allowance and the date from which sessions count against it. */
export function quotaWindow(access: PlanAccess, now: Date, offer: typeof OFFER = OFFER): QuotaWindow {
  if (offer.mode === 'sprint' && access.premium && access.plan === 'sprint') {
    return { limit: offer.sprintMocks, since: access.sprintStartedAt };
  }
  if (offer.mode === 'sprint' && !access.premium) return { limit: offer.freeMocks, since: null };
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return {
    limit: access.premium ? offer.sessionsPerMonth.premium : offer.sessionsPerMonth.free,
    since: monthStart.toISOString(),
  };
}

/** Free users and sprint buyers get short mocks. Full length is for a later subscription tier. */
export function allowedLength(access: PlanAccess, requested: InterviewLength, offer: typeof OFFER = OFFER): InterviewLength {
  if (requested === 'short') return 'short';
  return access.premium && (offer.mode === 'tiers' || access.plan === 'subscription') ? 'full' : 'short';
}

export function premiumActive(row: { is_premium?: boolean | null; premium_until?: string | null } | null, now: Date): boolean {
  return !!row?.is_premium && (!row.premium_until || new Date(row.premium_until) > now);
}
