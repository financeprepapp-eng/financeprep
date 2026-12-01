import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

import { entitlementActive, isSprintProduct } from './sprint';

/** RevenueCat entitlement id that unlocks premium. Must match the RevenueCat dashboard. */
export const ENTITLEMENT = 'premium';

// Public SDK keys (safe in the app). Set them in .env once the RevenueCat project exists.
const API_KEY = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});

export const purchasesAvailable = Platform.OS !== 'web' && !!API_KEY;

let configured = false;
const readyListeners = new Set<() => void>();

/**
 * Configures RevenueCat for a signed-in user. The Supabase user id is the RevenueCat
 * app user id, so the webhook can update the right profile.
 */
export async function configurePurchases(userId: string | null) {
  if (!purchasesAvailable) return;
  try {
    if (!configured) {
      Purchases.configure({ apiKey: API_KEY!, appUserID: userId ?? undefined });
      configured = true;
      readyListeners.forEach((l) => l());
    } else if (userId) {
      await Purchases.logIn(userId);
    } else {
      await Purchases.logOut();
    }
  } catch (e) {
    console.warn('RevenueCat setup failed', e);
  }
}

export function hasPremium(info: CustomerInfo | null) {
  return entitlementActive(info?.entitlements.active[ENTITLEMENT]);
}

/** The one-time 4-week sprint package of the current offering, if the store has it. */
export function sprintPackage(pkgs: PurchasesPackage[]): PurchasesPackage | undefined {
  return pkgs.find((p) => isSprintProduct(p.product.identifier));
}

/** Paid tiers (decided 2026-12-01, switched off for the sprint offer, see config/offer). */
export type Tier = 'plus' | 'pro';

/**
 * Tier of a store package, read from its product id (e.g. "financeprep_plus_monthly").
 * Prices always come from the store, never from the app.
 */
export function tierOf(pkg: PurchasesPackage): Tier | null {
  const id = pkg.product.identifier.toLowerCase();
  if (/(^|[._-])pro([._-]|$)/.test(id)) return 'pro';
  if (/(^|[._-])plus([._-]|$)/.test(id)) return 'plus';
  return null;
}

export async function getPackages(): Promise<PurchasesPackage[]> {
  if (!configured) return [];
  const offerings = await Purchases.getOfferings();
  return offerings.current?.availablePackages ?? [];
}

/** Returns true when premium is active after the purchase, false if the user cancelled. */
export async function buy(pkg: PurchasesPackage): Promise<boolean> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return hasPremium(customerInfo);
  } catch (e) {
    if ((e as { userCancelled?: boolean }).userCancelled) return false;
    throw e;
  }
}

export async function restore(): Promise<boolean> {
  return hasPremium(await Purchases.restorePurchases());
}

/** Live entitlement from the store, for instant unlock before the webhook lands. */
export function useStorePremium() {
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(configured);
  useEffect(() => {
    const l = () => setReady(true);
    readyListeners.add(l);
    return () => {
      readyListeners.delete(l);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const listener = (info: CustomerInfo) => setActive(hasPremium(info));
    Purchases.getCustomerInfo().then(listener).catch(() => {});
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [ready]);
  return active;
}
