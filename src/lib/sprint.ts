// Pure rules for the one-time sprint purchase. No React Native imports (unit tested).
import { OFFER } from '../config/offer';

const DAY_MS = 86_400_000;

/**
 * True when a lesson is behind the paywall for this user. Free users get `freeLessons` lessons;
 * the review queue and lessons already finished stay open. Nothing in the link can lift this:
 * the old `?onboarding=1` exception opened every paid lesson (security test 2026-12-26, M1).
 * The first onboarding lesson needs no exception, since nothing is completed at that point.
 */
export function lessonLocked(o: {
  sprintMode: boolean;
  /** Test build without a working store: testers could not buy, so nothing is locked. */
  openForTesters: boolean;
  isReview: boolean;
  alreadyDone: boolean;
  premiumLoading: boolean;
  premiumActive: boolean;
  completedCount: number;
  freeLessons: number;
}): boolean {
  if (!o.sprintMode || o.openForTesters || o.isReview || o.alreadyDone) return false;
  if (o.premiumLoading || o.premiumActive) return false;
  return o.completedCount >= o.freeLessons;
}

export function isSprintProduct(productId: string): boolean {
  return productId.toLowerCase() === OFFER.sprintProductId;
}

/** RevenueCat entitlement id that unlocks premium. Must match the RevenueCat dashboard exactly. */
export const ENTITLEMENT = 'FinancePrep';

type Info = {
  entitlements: { active: Record<string, { productIdentifier: string; latestPurchaseDate: string; expirationDate: string | null }> };
  nonSubscriptionTransactions: { productIdentifier: string; purchaseDate: string }[];
};

/**
 * When access from the store ends, as a timestamp. 0 = no access, Infinity = no end.
 * A one-time sprint has no store expiry (RevenueCat reports it as lifetime), so access ends
 * `sprintDays` after the latest purchase. Store subscriptions (tiers mode) keep the store's expiry.
 */
export function accessUntil(info: Info | null): number {
  const e = info?.entitlements.active[ENTITLEMENT];
  if (!info || !e) return 0;
  if (e.expirationDate) return Date.parse(e.expirationDate);
  if (!isSprintProduct(e.productIdentifier)) return Infinity;
  const purchases = info.nonSubscriptionTransactions.filter((t) => isSprintProduct(t.productIdentifier)).map((t) => Date.parse(t.purchaseDate));
  return Math.max(Date.parse(e.latestPurchaseDate), ...purchases) + OFFER.sprintDays * DAY_MS;
}

export type PurchaseProblem = 'cancelled' | 'pending' | 'offline' | 'notAllowed' | 'otherAccount' | 'failed';

/** Groups RevenueCat error codes (PURCHASES_ERROR_CODE) into what the user can do about them. */
export function purchaseProblem(e: unknown): PurchaseProblem {
  const { code, userCancelled } = (e ?? {}) as { code?: string | number; userCancelled?: boolean | null };
  if (userCancelled) return 'cancelled';
  switch (String(code)) {
    case '1':
      return 'cancelled';
    case '20': // Ask to Buy / bank approval: the purchase can still complete later.
      return 'pending';
    case '10':
    case '35':
      return 'offline';
    case '3':
      return 'notAllowed';
    case '7':
    case '13':
    case '40':
      return 'otherAccount';
    default:
      return 'failed';
  }
}

/** A Test Store key crashes every release build (also TestFlight) on purpose, so it counts as no key there. */
export function usableApiKey(key: string | undefined, dev: boolean): string | null {
  if (!key || (!dev && key.startsWith('test_'))) return null;
  return key;
}
