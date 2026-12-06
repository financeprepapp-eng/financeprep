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
} as const;

export type RateState = { callsLastMinute: number; callsLastDay: number; costLastDayUsd: number };

export type RateDecision = { ok: true } | { ok: false; code: 'rate_minute' | 'rate_day' | 'cost_day'; retryAfterSec: number };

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

export type Access = {
  premium: boolean;
  plan: string | null;
  sprintStartedAt: string | null;
};

export type QuotaWindow = { limit: number; since: string | null };

/** The plan's mock allowance and the date from which sessions count against it. */
export function quotaWindow(access: Access, now: Date, offer: typeof OFFER = OFFER): QuotaWindow {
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
export function allowedLength(access: Access, requested: InterviewLength, offer: typeof OFFER = OFFER): InterviewLength {
  if (requested === 'short') return 'short';
  return access.premium && (offer.mode === 'tiers' || access.plan === 'subscription') ? 'full' : 'short';
}

export function premiumActive(row: { is_premium?: boolean | null; premium_until?: string | null } | null, now: Date): boolean {
  return !!row?.is_premium && (!row.premium_until || new Date(row.premium_until) > now);
}
