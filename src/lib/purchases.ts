import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { create } from 'zustand';

import { supabase } from './supabase';
import { accessUntil, isSprintProduct, purchaseProblem, usableApiKey, type PurchaseProblem } from './sprint';

// Public SDK keys (safe in the app). Set them in .env and, for builds, as EAS environment variables.
const API_KEY = usableApiKey(
  Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
  }),
  __DEV__
);

export const purchasesAvailable = Platform.OS !== 'web' && !!API_KEY;

/** Access according to the store, for instant unlock before the webhook lands. */
export const useStoreAccess = create<{ until: number; loading: boolean }>(() => ({ until: 0, loading: purchasesAvailable }));

/** Counts up when the server-side access should be read again (see usePremium). */
export const useAccessCheck = create<{ n: number }>(() => ({ n: 0 }));
export const refreshAccess = () => useAccessCheck.setState((s) => ({ n: s.n + 1 }));

/**
 * Asks the server to check the purchase at the store service now, instead of waiting for the
 * webhook. The paid mock interviews depend on the server knowing the purchase. True when the
 * server sees running access. Failing is fine: the webhook still arrives.
 */
export async function syncPurchase(): Promise<boolean> {
  try {
    const { data } = await supabase.functions.invoke<{ active?: boolean }>('sync-purchases', { body: {} });
    return data?.active === true;
  } catch {
    return false;
  } finally {
    refreshAccess();
  }
}

/**
 * Runs `start` again after a sync when the server says "free limit used" although the store shows
 * a paid sprint: right after buying, the server may not know the purchase yet.
 */
export async function withPurchaseSync<T>(start: () => Promise<T>): Promise<T> {
  try {
    return await start();
  } catch (e) {
    const { code, premium } = (e ?? {}) as { code?: string; premium?: boolean };
    if (code !== 'limit' || premium !== false || useStoreAccess.getState().until <= Date.now()) throw e;
    if (!(await syncPurchase())) throw e;
    return start();
  }
}

let configured = false;
/** The account RevenueCat is logged in to, null while signed out or switching. */
let currentUser: string | null = null;
let queue: Promise<void> = Promise.resolve();

const setInfo = (info: CustomerInfo) => useStoreAccess.setState({ until: accessUntil(info) });

/**
 * Connects RevenueCat to the signed-in user. The Supabase user id is the RevenueCat app user id,
 * so the webhook can update the right profile and purchases can be restored (one-time purchases
 * are not on the store receipt). Without an account RevenueCat stays off: nothing can be bought then.
 */
export function configurePurchases(userId: string | null): Promise<void> {
  if (!purchasesAvailable) return Promise.resolve();
  // One switch at a time, so a quick sign-out and sign-in can't mix up accounts.
  queue = queue.then(() => switchUser(userId));
  return queue;
}

async function switchUser(userId: string | null) {
  if (userId === currentUser && (configured || !userId)) {
    useStoreAccess.setState({ loading: false });
    return;
  }
  currentUser = null;
  useStoreAccess.setState({ until: 0, loading: true });
  try {
    if (!userId) {
      if (configured) await Purchases.logOut();
    } else if (!configured) {
      Purchases.configure({ apiKey: API_KEY!, appUserID: userId });
      configured = true;
      currentUser = userId;
      Purchases.addCustomerInfoUpdateListener((info) => {
        if (currentUser) setInfo(info);
      });
      setInfo(await Purchases.getCustomerInfo());
    } else {
      const { customerInfo } = await Purchases.logIn(userId);
      currentUser = userId;
      setInfo(customerInfo);
    }
  } catch (e) {
    console.warn('RevenueCat setup failed', e);
  } finally {
    useStoreAccess.setState({ loading: false });
  }
}

/** Makes sure a purchase or restore lands on this account, also when the first login failed offline. */
async function requireUser(userId: string) {
  await configurePurchases(userId);
  if (currentUser !== userId) throw new Error('RevenueCat is not connected to this account');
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

export async function getPackages(userId: string): Promise<PurchasesPackage[]> {
  await requireUser(userId);
  const offerings = await Purchases.getOfferings();
  return offerings.current?.availablePackages ?? [];
}

/** The one-time 4-week sprint package: from the current offering, else from any other. */
export async function getSprintPackage(userId: string): Promise<PurchasesPackage | null> {
  await requireUser(userId);
  const { current, all } = await Purchases.getOfferings();
  const pkgs = [current, ...Object.values(all)].flatMap((o) => o?.availablePackages ?? []);
  return pkgs.find((p) => isSprintProduct(p.product.identifier)) ?? null;
}

/** 'locked': the store took the payment but the entitlement is not active (yet). */
export type BuyResult = 'active' | 'locked' | PurchaseProblem;

export async function buy(pkg: PurchasesPackage, userId: string): Promise<BuyResult> {
  try {
    await requireUser(userId);
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    setInfo(customerInfo);
    const active = accessUntil(customerInfo) > Date.now();
    // Not awaited when the store already unlocked: the screen should not wait for the server.
    const synced = syncPurchase();
    return active || (await synced) ? 'active' : 'locked';
  } catch (e) {
    const problem = purchaseProblem(e);
    if (problem === 'failed') console.warn('Purchase failed', e);
    return problem;
  }
}

/** 'none': the restore worked, but this account has no running access. */
export async function restore(userId: string): Promise<'active' | 'none' | PurchaseProblem> {
  try {
    await requireUser(userId);
    const info = await Purchases.restorePurchases();
    setInfo(info);
    const active = accessUntil(info) > Date.now();
    const synced = syncPurchase();
    return active || (await synced) ? 'active' : 'none';
  } catch (e) {
    return purchaseProblem(e);
  }
}
