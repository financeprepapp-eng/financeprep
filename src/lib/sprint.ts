// Pure rules for the one-time sprint purchase. No React Native imports (unit tested).
import { OFFER } from '../config/offer';

const DAY_MS = 86_400_000;

export function isSprintProduct(productId: string): boolean {
  return productId.toLowerCase() === OFFER.sprintProductId;
}

/**
 * A one-time sprint has no store expiry, so access ends `sprintDays` after the purchase.
 * Store subscriptions (tiers mode) keep the store's own expiry.
 */
export function entitlementActive(
  e: { productIdentifier: string; latestPurchaseDate: string; expirationDate: string | null } | undefined,
  now: number = Date.now()
): boolean {
  if (!e) return false;
  if (isSprintProduct(e.productIdentifier) && !e.expirationDate) {
    return new Date(e.latestPurchaseDate).getTime() + OFFER.sprintDays * DAY_MS > now;
  }
  return e.expirationDate ? new Date(e.expirationDate).getTime() > now : true;
}
