/// <reference types="node" />
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';

import { BUSINESS, LEGAL_DRAFT, LEGAL_URLS } from '../src/config/legal';
import { OFFER } from '../src/config/offer';
import { accessUntil, ENTITLEMENT, lessonLocked, purchaseProblem, usableApiKey } from '../src/lib/sprint';
import * as hook from '../supabase/functions/_shared/revenuecat.ts';

const DAY = 86_400_000;
const START = Date.parse('2026-12-01T10:00:00Z');
const NOW = START + 5 * DAY;
const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';
const iso = (t: number) => new Date(t).toISOString();

describe('store access in the app', () => {
  const info = (e: object | null, tx: string[] = []) => ({
    entitlements: { active: (e ? { FinancePrep: { productIdentifier: OFFER.sprintProductId, latestPurchaseDate: iso(START), expirationDate: null, ...e } } : {}) as Record<string, { productIdentifier: string; latestPurchaseDate: string; expirationDate: string | null }> },
    nonSubscriptionTransactions: tx.map((purchaseDate) => ({ productIdentifier: OFFER.sprintProductId, purchaseDate })),
  });
  it('ends 28 days after the latest sprint purchase', () => {
    assert.equal(accessUntil(info({})), START + 28 * DAY);
    assert.equal(accessUntil(info({}, [iso(START), iso(START + 40 * DAY)])), START + 68 * DAY);
  });
  it('gives nothing without the entitlement', () => {
    assert.equal(accessUntil(null), 0);
    assert.equal(accessUntil(info(null, [iso(START)])), 0);
  });
  it('uses the store expiry for subscriptions', () =>
    assert.equal(accessUntil(info({ productIdentifier: 'financeprep_pro_monthly', expirationDate: iso(NOW) })), NOW));
  it('sorts store errors by what the user can do', () => {
    assert.equal(purchaseProblem({ userCancelled: true, code: '2' }), 'cancelled');
    assert.equal(purchaseProblem({ code: '20' }), 'pending');
    assert.equal(purchaseProblem({ code: '35' }), 'offline');
    assert.equal(purchaseProblem({ code: '3' }), 'notAllowed');
    assert.equal(purchaseProblem({ code: '7' }), 'otherAccount');
    assert.equal(purchaseProblem(new Error('x')), 'failed');
  });
  it('ignores a Test Store key in release builds, where it would crash', () => {
    assert.equal(usableApiKey('test_abc', false), null);
    assert.equal(usableApiKey('test_abc', true), 'test_abc');
    assert.equal(usableApiKey('appl_abc', false), 'appl_abc');
    assert.equal(usableApiKey('', true), null);
  });
});

describe('RevenueCat webhook', () => {
  const free = (id = A): hook.ProfileRow => ({ id, is_premium: false, premium_until: null, plan: null, sprint_started_at: null });
  const event = (type: string, extra: Partial<hook.RcEvent> = {}): hook.RcEvent => ({
    type,
    app_user_id: A,
    product_id: hook.SPRINT_PRODUCT,
    purchased_at_ms: START,
    entitlement_ids: ['FinancePrep'],
    ...extra,
  });
  /** Applies an event like the function does. */
  const apply = (e: hook.RcEvent, rows: hook.ProfileRow[]) => {
    const updates = hook.profileUpdates(e, rows, NOW);
    return rows.map((r) => updates.filter((u) => u.id === r.id).reduce((x, u) => ({ ...x, ...u.update }), r));
  };
  const paid = apply(event('NON_RENEWING_PURCHASE'), [free()])[0];

  it('uses the same offer as the app', () => {
    assert.deepEqual([hook.ENTITLEMENT, hook.SPRINT_PRODUCT, hook.SPRINT_DAYS], [ENTITLEMENT, OFFER.sprintProductId, OFFER.sprintDays]);
  });
  it('unlocks a purchase for 28 days, even when the product has no entitlement', () => {
    assert.deepEqual(paid, { id: A, is_premium: true, premium_until: iso(START + 28 * DAY), plan: 'sprint', sprint_started_at: iso(START), sprint_key: `at:${Math.floor(START / 1000)}` });
    assert.equal(apply(event('NON_RENEWING_PURCHASE', { entitlement_ids: null }), [free()])[0].is_premium, true);
  });
  it('revokes a refund, and a late retry of the purchase does not unlock it again', () => {
    const refunded = apply(event('CANCELLATION'), [paid]);
    assert.equal(refunded[0].is_premium, false);
    assert.equal(apply(event('NON_RENEWING_PURCHASE'), refunded)[0].is_premium, false);
    assert.equal(apply(event('REFUND_REVERSED'), refunded)[0].is_premium, true);
  });
  it('keeps the current sprint when an older one is refunded or resent', () => {
    const second = apply(event('NON_RENEWING_PURCHASE', { purchased_at_ms: START + 3 * DAY }), [paid]);
    assert.deepEqual(apply(event('CANCELLATION'), second), second);
    assert.deepEqual(apply(event('NON_RENEWING_PURCHASE'), second), second);
  });
  it('moves the sprint on a transfer, also when retried, and back again', () => {
    const e = event('TRANSFER', { app_user_id: undefined, product_id: undefined, transferred_from: [A], transferred_to: [B] });
    assert.deepEqual(hook.eventUserIds(e), [A, B]);
    const moved = apply(e, [paid, free(B)]);
    assert.deepEqual(moved.map((r) => [r.is_premium, r.premium_until]), [[false, null], [true, paid.premium_until]]);
    assert.deepEqual(apply(e, moved), moved);
    assert.equal(apply({ ...e, transferred_from: [B], transferred_to: [A] }, moved)[0].is_premium, true);
  });
  // Second security review 2026-12-28: mocks are counted per purchase, so the key must follow it.
  it('names the purchase by its store transaction and keeps that name on every account', () => {
    const tx = { store: 'APP_STORE', transaction_id: '2000000999', original_transaction_id: '2000000123' };
    const bought = apply(event('NON_RENEWING_PURCHASE', tx), [free()])[0];
    assert.equal(bought.sprint_key, 'app_store:2000000123');
    assert.equal(hook.sprintKey({ type: 'x', transaction_id: ' 77 ' }, START), 'store:77');
    assert.equal(hook.sprintKey({ type: 'x', original_transaction_id: 5 as never }, START), `at:${Math.floor(START / 1000)}`);
    assert.ok(hook.sprintKey({ type: 'x', transaction_id: 'x'.repeat(500) }, START).length <= 200);
    // A restore on another account moves the key with the access, and back again.
    const e = event('TRANSFER', { app_user_id: undefined, product_id: undefined, transferred_from: [A], transferred_to: [B] });
    const moved = apply(e, [bought, free(B)]);
    assert.equal(moved[1].sprint_key, 'app_store:2000000123');
    assert.equal(apply({ ...e, transferred_from: [B], transferred_to: [A] }, moved)[0].sprint_key, 'app_store:2000000123');
    // A reversed refund of the same sprint keeps the key, even if that event names it differently.
    const refunded = apply(event('CANCELLATION', tx), [bought]);
    assert.equal(apply(event('REFUND_REVERSED', { store: 'APP_STORE' }), refunded)[0].sprint_key, 'app_store:2000000123');
    // A second purchase is a new allowance.
    const again = apply(event('NON_RENEWING_PURCHASE', { ...tx, original_transaction_id: '2000000456', purchased_at_ms: START + 3 * DAY }), [bought])[0];
    assert.equal(again.sprint_key, 'app_store:2000000456');
  });
  it('gives a purchase the same name whether the webhook or the sync reports it', () => {
    const date = new Date(START).toISOString();
    const subscriber = {
      entitlements: { FinancePrep: { product_identifier: hook.SPRINT_PRODUCT, purchase_date: date } },
      non_subscriptions: { [hook.SPRINT_PRODUCT]: [{ purchase_date: date, is_sandbox: false, store: 'app_store', store_transaction_id: '2000000123' }] },
    };
    const synced = apply(hook.subscriberEvent(A, subscriber)!, [free()])[0];
    const hooked = apply(event('NON_RENEWING_PURCHASE', { store: 'APP_STORE', transaction_id: '2000000123', original_transaction_id: '2000000123' }), [free()])[0];
    assert.equal(synced.sprint_key, 'app_store:2000000123');
    assert.deepEqual(synced, hooked);
  });
  it('ignores anonymous ids, unknown profiles and other entitlements', () => {
    assert.deepEqual(hook.eventUserIds({ type: 'INITIAL_PURCHASE', app_user_id: '$RCAnonymousID:x' }), []);
    assert.deepEqual(hook.profileUpdates(event('NON_RENEWING_PURCHASE'), [], NOW), []);
    assert.deepEqual(hook.profileUpdates(event('INITIAL_PURCHASE', { product_id: 'x', entitlement_ids: ['other'] }), [free()], NOW), []);
  });
});

// Security test 2026-12-26 (M1, M2).
describe('test purchases (sandbox)', () => {
  const buy = { type: 'NON_RENEWING_PURCHASE', app_user_id: A, product_id: hook.SPRINT_PRODUCT, purchased_at_ms: START };
  const none = hook.sandboxPolicy(() => undefined);

  it('are ignored by default, production purchases are not', () => {
    assert.deepEqual(none, { allowAll: false, users: [] });
    assert.equal(hook.eventAllowed({ ...buy, environment: 'PRODUCTION' }, none), true);
    assert.equal(hook.eventAllowed(buy, none), true, 'no environment field: production');
    assert.equal(hook.eventAllowed({ ...buy, environment: 'SANDBOX' }, none), false);
    assert.equal(hook.eventAllowed({ ...buy, environment: 'sandbox' }, none), false);
    assert.equal(hook.eventAllowed({ ...buy, environment: 'STAGING' }, none), false, 'unknown environments are not production');
  });

  it('count for listed test accounts only', () => {
    const policy = hook.sandboxPolicy((n) => (n === 'REVENUECAT_SANDBOX_USERS' ? ` ${A.toUpperCase()} , not-a-uuid,` : undefined));
    assert.deepEqual(policy, { allowAll: false, users: [A] });
    assert.equal(hook.eventAllowed({ ...buy, environment: 'SANDBOX' }, policy), true);
    assert.equal(hook.eventAllowed({ ...buy, app_user_id: B, environment: 'SANDBOX' }, policy), false);
    // A transfer must not move sandbox access to an account that is not listed.
    assert.equal(hook.eventAllowed({ type: 'TRANSFER', transferred_from: [A], transferred_to: [B], environment: 'SANDBOX' }, policy), false);
    assert.equal(hook.eventAllowed({ type: 'NON_RENEWING_PURCHASE', app_user_id: '$RCAnonymousID:abc', environment: 'SANDBOX' }, policy), false);
  });

  it('can be allowed for everyone during the TestFlight phase, only with an explicit "true"', () => {
    const on = hook.sandboxPolicy((n) => (n === 'REVENUECAT_ALLOW_SANDBOX' ? ' True ' : undefined));
    assert.equal(hook.eventAllowed({ ...buy, environment: 'SANDBOX' }, on), true);
    for (const v of ['1', 'yes', '', 'false']) {
      assert.equal(hook.sandboxPolicy((n) => (n === 'REVENUECAT_ALLOW_SANDBOX' ? v : undefined)).allowAll, false, v);
    }
  });
});

describe('paywall on lessons', () => {
  const free = { sprintMode: true, openForTesters: false, isReview: false, alreadyDone: false, premiumLoading: false, premiumActive: false, completedCount: 1, freeLessons: OFFER.freeLessons };
  it('locks paid lessons for free users once the free lesson is used', () => {
    assert.equal(lessonLocked(free), true);
    assert.equal(lessonLocked({ ...free, completedCount: 0 }), false, 'the first lesson (onboarding) is free');
  });
  it('has no input a link could set', () => {
    // The old `?onboarding=1` exception is gone: the function does not take it.
    assert.equal(lessonLocked({ ...free, onboarding: '1' } as never), true);
  });
  it('keeps the review queue, finished lessons and buyers open', () => {
    assert.equal(lessonLocked({ ...free, isReview: true }), false);
    assert.equal(lessonLocked({ ...free, alreadyDone: true }), false);
    assert.equal(lessonLocked({ ...free, premiumActive: true }), false);
    assert.equal(lessonLocked({ ...free, premiumLoading: true }), false);
    assert.equal(lessonLocked({ ...free, sprintMode: false }), false);
    assert.equal(lessonLocked({ ...free, openForTesters: true }), false);
  });
});

// Security test 2026-12-26 (N2): a late, older event must not reopen an expired subscription.
describe('subscription events out of order', () => {
  const free: hook.ProfileRow = { id: A, is_premium: false, premium_until: null, plan: null, sprint_started_at: null, rc_event_at: null };
  const sub = { app_user_id: A, product_id: 'financeprep_pro_monthly', entitlement_ids: [hook.ENTITLEMENT] };
  const apply = (row: hook.ProfileRow, e: hook.RcEvent) => {
    const [u] = hook.profileUpdates(e, [row], NOW);
    return u ? { ...row, ...u.update } : row;
  };

  it('ignores a RENEWAL that is older than the EXPIRATION already applied', () => {
    let row = apply(free, { ...sub, type: 'RENEWAL', event_timestamp_ms: START, expiration_at_ms: START + 30 * DAY });
    assert.equal(row.is_premium, true);
    row = apply(row, { ...sub, type: 'EXPIRATION', event_timestamp_ms: START + 31 * DAY });
    assert.equal(row.is_premium, false);
    assert.equal(row.rc_event_at, iso(START + 31 * DAY));
    const late = apply(row, { ...sub, type: 'RENEWAL', event_timestamp_ms: START + DAY, expiration_at_ms: null });
    assert.equal(late.is_premium, false, 'the old event changed nothing');
    assert.deepEqual(hook.profileUpdates({ ...sub, type: 'RENEWAL', event_timestamp_ms: START + DAY }, [row], NOW), []);
  });

  it('still applies newer events and retries of the same event', () => {
    let row = apply(free, { ...sub, type: 'EXPIRATION', event_timestamp_ms: START });
    row = apply(row, { ...sub, type: 'RENEWAL', event_timestamp_ms: START + DAY, expiration_at_ms: START + 31 * DAY });
    assert.equal(row.is_premium, true);
    const again = apply(row, { ...sub, type: 'RENEWAL', event_timestamp_ms: START + DAY, expiration_at_ms: START + 31 * DAY });
    assert.deepEqual(again, row);
  });

  it('never turns an unreadable date into access without an end', () => {
    assert.deepEqual(hook.profileUpdates({ ...sub, type: 'RENEWAL', expiration_at_ms: 'abc' as never }, [free], NOW), []);
    assert.deepEqual(hook.profileUpdates({ ...sub, type: 'RENEWAL', expiration_at_ms: Number.NaN }, [free], NOW), []);
    // A malformed purchase time on the sprint is ignored instead of crashing the webhook.
    assert.deepEqual(hook.profileUpdates({ type: 'NON_RENEWING_PURCHASE', app_user_id: A, product_id: hook.SPRINT_PRODUCT, purchased_at_ms: 'abc' as never }, [free], NOW), []);
  });
});

// Payment finish 2026-12-28: lost webhooks (sync-purchases) and refunds that overtake the purchase.
describe('purchase sync and event order', () => {
  const free: hook.ProfileRow = { id: A, is_premium: false, premium_until: null, plan: null, sprint_started_at: null };
  const apply = (row: hook.ProfileRow, e: hook.RcEvent, now = NOW) => ({ ...row, ...hook.profileUpdates(e, [row], now)[0]?.update });
  const event = (type: string, at: number): hook.RcEvent => ({ type, app_user_id: A, product_id: hook.SPRINT_PRODUCT, purchased_at_ms: at });
  const restDate = '2026-12-01T10:00:00Z';
  const subscriber = (o: { product?: string; sandbox?: boolean; tx?: string | null; date?: string } = {}) => ({
    entitlements: { FinancePrep: { expires_date: null, product_identifier: o.product ?? hook.SPRINT_PRODUCT, purchase_date: o.date ?? restDate } },
    non_subscriptions: o.tx === null ? {} : { [hook.SPRINT_PRODUCT]: [{ purchase_date: '2026-01-01T00:00:00Z', is_sandbox: true }, { purchase_date: o.tx ?? restDate, is_sandbox: o.sandbox ?? false }] },
  });

  it('gives the same access as the webhook, which sends milliseconds', () => {
    const synced = apply(free, hook.subscriberEvent(A, subscriber())!);
    assert.deepEqual(synced, apply(free, event('NON_RENEWING_PURCHASE', START + 789)));
    assert.deepEqual(hook.profileUpdates(event('NON_RENEWING_PURCHASE', START + 789), [synced], NOW), [], 'the webhook after it changes nothing');
    assert.equal(apply(synced, event('CANCELLATION', START + 789)).is_premium, false, 'a refund still finds it');
  });
  it('does not reopen a refunded sprint', () => {
    const refunded = apply(apply(free, event('NON_RENEWING_PURCHASE', START)), event('CANCELLATION', START));
    assert.deepEqual(apply(refunded, hook.subscriberEvent(A, subscriber())!), refunded);
  });
  it('ignores customers without the sprint entitlement or its transaction', () => {
    for (const s of [null, {}, { entitlements: {}, non_subscriptions: subscriber().non_subscriptions }, subscriber({ product: 'other' }), subscriber({ tx: null }), subscriber({ date: 'x' }), subscriber({ tx: '2026-11-01T00:00:00Z' })]) {
      assert.equal(hook.subscriberEvent(A, s), null);
    }
  });
  it('marks test purchases, also when the flag is missing', () => {
    const env = (s: object) => hook.subscriberEvent(A, s)?.environment;
    assert.equal(env(subscriber()), 'PRODUCTION');
    assert.equal(env(subscriber({ sandbox: true })), 'SANDBOX');
    assert.equal(env({ ...subscriber(), non_subscriptions: { [hook.SPRINT_PRODUCT]: [{ purchase_date: restDate }] } }), 'SANDBOX');
  });
  it('keeps a purchase locked when its refund arrived first, but not a new purchase', () => {
    const refunded = apply(free, event('CANCELLATION', START));
    assert.equal(apply(refunded, event('NON_RENEWING_PURCHASE', START)).is_premium, false);
    assert.equal(apply(refunded, event('NON_RENEWING_PURCHASE', START + DAY)).is_premium, true);
  });
  it('leaves running access alone when an unknown newer purchase is refunded', () => {
    const paid = apply(free, event('NON_RENEWING_PURCHASE', START));
    assert.deepEqual(apply(paid, event('CANCELLATION', START + DAY)), paid);
  });
  it('allows a second sprint after the first one ended', () => {
    const paid = apply(free, event('NON_RENEWING_PURCHASE', START));
    const again = apply(paid, event('NON_RENEWING_PURCHASE', START + 40 * DAY), START + 41 * DAY);
    assert.equal(again.premium_until, iso(START + 68 * DAY));
  });
});

describe('build check', () => {
  const check = (env: Record<string, string>) => {
    const { status, stderr } = spawnSync(process.execPath, ['scripts/check-build-env.mjs'], {
      encoding: 'utf8',
      env: { NODE_ENV: 'test', EXPO_PUBLIC_SUPABASE_URL: 'https://x.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x', EAS_BUILD_PLATFORM: 'ios', ...env },
    });
    const problems = stderr.split('\n').filter(Boolean);
    assert.equal(status, problems.length ? 1 : 0);
    const legal = problems.filter((p) => p.includes('src/config/legal.ts'));
    return { legal: legal.length, other: problems.length - legal.length };
  };
  /** 1 when something besides the legal texts stops the build, else 0. */
  const run = (env: Record<string, string>) => Math.min(check(env).other, 1);
  it('stops a store build with unfinished legal texts, but no test build', () => {
    const open = LEGAL_DRAFT || JSON.stringify([BUSINESS, LEGAL_URLS]).includes('[PLACEHOLDER');
    assert.equal(check({ EAS_BUILD_PROFILE: 'production' }).legal > 0, open);
    assert.equal(check({ EAS_BUILD_PROFILE: 'testflight' }).legal, 0);
  });
  it('stops a store build that could not sell the sprint', () => {
    assert.equal(run({ EAS_BUILD_PROFILE: 'production' }), 1);
    assert.equal(run({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_REVENUECAT_IOS_KEY: 'test_x' }), 1);
    assert.equal(run({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_REVENUECAT_IOS_KEY: 'appl_x' }), 0);
    assert.equal(run({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_REVENUECAT_IOS_KEY: 'appl_x', EXPO_PUBLIC_TEST_BUILD: '1' }), 1);
    assert.equal(run({ EAS_BUILD_PROFILE: 'production', EAS_BUILD_PLATFORM: 'android', EXPO_PUBLIC_REVENUECAT_IOS_KEY: 'appl_x' }), 1);
  });
  it('lets test builds run without a store key, but never with a secret one', () => {
    assert.equal(run({ EAS_BUILD_PROFILE: 'testflight', EXPO_PUBLIC_TEST_BUILD: '1' }), 0);
    assert.equal(run({ EAS_BUILD_PROFILE: 'testflight', EXPO_PUBLIC_REVENUECAT_IOS_KEY: 'sk_x' }), 1);
  });
});
