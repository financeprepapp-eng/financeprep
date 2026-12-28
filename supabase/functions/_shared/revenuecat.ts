// Pure rules for the RevenueCat webhook: event + current profiles in, profile updates out.
// No Deno or Supabase imports, so it is unit tested with Node (tests/revenuecat.test.ts).

/** Entitlement id in the RevenueCat dashboard (keep in sync with src/lib/sprint.ts). */
export const ENTITLEMENT = 'FinancePrep';
// One-time 4-week IB sprint (keep in sync with src/config/offer.ts). It has no store expiry,
// so access ends SPRINT_DAYS after the purchase.
export const SPRINT_PRODUCT = 'financeprep_ib_sprint_4w';
export const SPRINT_DAYS = 28;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Events that mean the user has (or keeps) access until expiration_at_ms (subscriptions only).
const ACTIVE = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE', 'CANCELLATION', 'BILLING_ISSUE', 'SUBSCRIPTION_EXTENDED', 'TEMPORARY_ENTITLEMENT_GRANT']);

export type RcEvent = {
  type: string;
  /** "PRODUCTION" or "SANDBOX" (test purchases: Xcode, TestFlight, App Review, sandbox testers). */
  environment?: string | null;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  entitlement_ids?: string[] | null;
  expiration_at_ms?: number | null;
  purchased_at_ms?: number | null;
  /** When the event happened at RevenueCat. Used to ignore events that arrive out of order. */
  event_timestamp_ms?: number | null;
  product_id?: string | null;
  /** Store transaction of the purchase. The original id stays the same when a purchase is restored. */
  transaction_id?: string | null;
  original_transaction_id?: string | null;
  /** APP_STORE, PLAY_STORE, ... */
  store?: string | null;
  transferred_from?: string[];
  transferred_to?: string[];
};

export type ProfileRow = {
  id: string;
  is_premium: boolean;
  premium_until: string | null;
  plan: string | null;
  sprint_started_at: string | null;
  /** The purchase behind the sprint (see sprintKey). Mock interviews are counted per purchase. */
  sprint_key?: string | null;
  /** Time of the last subscription event applied to this profile. */
  rc_event_at?: string | null;
};

export type ProfileUpdate = Partial<Omit<ProfileRow, 'id'>>;

const uuids = (ids: (string | undefined)[] | undefined) => (ids ?? []).filter((id): id is string => !!id && UUID.test(id));

/** Profile ids an event is about. The app uses the Supabase user id as the RevenueCat app user id. */
export function eventUserIds(e: RcEvent): string[] {
  if (e.type === 'TRANSFER') return [...new Set([...uuids(e.transferred_from), ...uuids(e.transferred_to)])];
  return uuids([e.app_user_id, e.original_app_user_id, ...(e.aliases ?? [])]).slice(0, 1);
}

export type SandboxPolicy = {
  /** Accept every sandbox event. For the TestFlight phase only; switch off before the store launch. */
  allowAll: boolean;
  /** Supabase user ids whose sandbox purchases count (own test accounts, the App Review demo account). */
  users: string[];
};

/** Reads REVENUECAT_ALLOW_SANDBOX ("true") and REVENUECAT_SANDBOX_USERS (comma-separated user ids). */
export function sandboxPolicy(env: (name: string) => string | undefined): SandboxPolicy {
  return {
    allowAll: env('REVENUECAT_ALLOW_SANDBOX')?.trim().toLowerCase() === 'true',
    users: (env('REVENUECAT_SANDBOX_USERS') ?? '').split(',').map((s) => s.trim().toLowerCase()).filter((s) => UUID.test(s)),
  };
}

/**
 * False for a test purchase that must not give real access. Anyone can make sandbox purchases
 * for free, so they only count for listed test accounts (or for everyone while allowAll is on).
 * Events without an environment are treated as production, as RevenueCat marks every test event.
 */
export function eventAllowed(e: RcEvent, policy: SandboxPolicy): boolean {
  const env = (e.environment ?? '').trim().toUpperCase();
  if (!env || env === 'PRODUCTION') return true;
  if (policy.allowAll) return true;
  const ids = eventUserIds(e).map((id) => id.toLowerCase());
  return ids.length > 0 && ids.every((id) => policy.users.includes(id));
}

const ms = (iso: string | null | undefined) => (iso ? Date.parse(iso) : null);
/**
 * A purchase time cut to whole seconds. The webhook sends milliseconds, the REST API seconds;
 * both must store the same start, because it identifies the sprint (refunds, mocks already used).
 */
const second = (t: number) => Math.floor(t / 1000) * 1000;
/** A timestamp from the event, or null when it is missing or not a plausible number. */
const stamp = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 8.64e15 ? v : null);
// sprint_started_at stays after a refund or transfer, so a late retry of the purchase can't unlock it again.
const REVOKED: ProfileUpdate = { is_premium: false, premium_until: null, plan: null };

/**
 * Names the purchase behind a sprint: store and original transaction id, which stay the same when
 * the purchase is restored on another account. The database counts the sprint's mock interviews
 * under this key (table sprint_usage), so moving a purchase between accounts never refills them.
 * Without a transaction id the purchase time stands in, in whole seconds, because other sources
 * of the same purchase (RevenueCat's REST API) do not carry milliseconds.
 */
export function sprintKey(e: RcEvent, start: number): string {
  const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const id = text(e.original_transaction_id) ?? text(e.transaction_id);
  const key = id ? `${(text(e.store) ?? 'store').toLowerCase()}:${id}` : `at:${Math.floor(start / 1000)}`;
  return key.slice(0, 200);
}

/** Updates to apply in order. Safe to run again when RevenueCat retries an event. */
export function profileUpdates(e: RcEvent, rows: ProfileRow[], now: number): { id: string; update: ProfileUpdate }[] {
  if (e.type === 'TRANSFER') return transferUpdates(e, rows, now);

  const id = eventUserIds(e)[0];
  const row = rows.find((r) => r.id === id);
  if (!row) return [];

  // The sprint is recognized by product id, so a paying user gets access even if the
  // product is not attached to the entitlement in RevenueCat.
  if ((e.product_id ?? '').toLowerCase() === SPRINT_PRODUCT) {
    // A malformed purchase time is not guessed: the event changes nothing.
    if (e.purchased_at_ms != null && stamp(e.purchased_at_ms) === null) return [];
    const start = second(stamp(e.purchased_at_ms) ?? now);
    const known = ms(row.sprint_started_at);
    if (e.type === 'NON_RENEWING_PURCHASE' || e.type === 'REFUND_REVERSED') {
      // Late or repeated event: a newer sprint, or this one, is already recorded.
      if (known !== null && (known > start || (known === start && e.type === 'NON_RENEWING_PURCHASE'))) return [];
      const update: ProfileUpdate = {
        is_premium: true,
        premium_until: new Date(start + SPRINT_DAYS * 86_400_000).toISOString(),
        plan: 'sprint',
        sprint_started_at: new Date(start).toISOString(),
        // The same sprint again (refund reversed): keep the key its mocks were counted under.
        sprint_key: known === start && row.sprint_key ? row.sprint_key : sprintKey(e, start),
      };
      return [{ id, update }];
    }
    // For a one-time purchase, CANCELLATION means refunded. Only the current sprint is revoked.
    if (e.type === 'CANCELLATION' || e.type === 'EXPIRATION') {
      if (row.plan === 'sprint' && known === start) return [{ id, update: REVOKED }];
      // The refund arrived before its purchase: remember it, so the late purchase stays locked.
      // An account with running access is left alone.
      const running = row.is_premium && (ms(row.premium_until) ?? Infinity) > now;
      if (e.type === 'CANCELLATION' && !running && (known === null || known < start)) {
        return [{ id, update: { ...REVOKED, sprint_started_at: new Date(start).toISOString() } }];
      }
      return [];
    }
    return [];
  }

  if (e.entitlement_ids && !e.entitlement_ids.includes(ENTITLEMENT)) return [];
  // Events can arrive late or twice. One that is older than the last applied event must not
  // undo it (a late RENEWAL after the EXPIRATION would reopen the subscription for good).
  const at = stamp(e.event_timestamp_ms);
  const last = ms(row.rc_event_at);
  if (at !== null && last !== null && at < last) return [];
  const seen = at !== null ? { rc_event_at: new Date(at).toISOString() } : {};
  if (ACTIVE.has(e.type)) {
    const expires = stamp(e.expiration_at_ms);
    // Access without an end date is only given when the event really has none, not when the date is unreadable.
    if (e.expiration_at_ms != null && expires === null) return [];
    const until = expires !== null ? new Date(expires).toISOString() : null;
    return [{ id, update: { is_premium: true, premium_until: until, plan: 'subscription', ...seen } }];
  }
  if (e.type === 'EXPIRATION') return [{ id, update: { ...REVOKED, ...seen } }];
  return [];
}

/**
 * The sprint a customer owns right now, read from RevenueCat's REST API (GET /v1/subscribers/{id})
 * and written as a purchase event, so it goes through the same rules as the webhook.
 * Null unless the entitlement is granted by the sprint and its transaction is listed: a refunded
 * purchase loses the entitlement, and without the transaction we can't tell a test purchase.
 */
export function subscriberEvent(userId: string, subscriber: unknown): RcEvent | null {
  const s = (subscriber ?? {}) as {
    entitlements?: Record<string, { product_identifier?: string; purchase_date?: string } | undefined>;
    non_subscriptions?: Record<string, { purchase_date?: string; is_sandbox?: boolean; store?: string; store_transaction_id?: string }[] | undefined>;
  };
  const entitlement = s.entitlements?.[ENTITLEMENT];
  if ((entitlement?.product_identifier ?? '').toLowerCase() !== SPRINT_PRODUCT) return null;
  const bought = Date.parse(entitlement?.purchase_date ?? '');
  if (!Number.isFinite(bought)) return null;
  const tx = Object.entries(s.non_subscriptions ?? {})
    .filter(([product]) => product.toLowerCase() === SPRINT_PRODUCT)
    .flatMap(([, list]) => list ?? [])
    .find((x) => second(Date.parse(x.purchase_date ?? '')) === second(bought));
  if (!tx) return null;
  return {
    type: 'NON_RENEWING_PURCHASE',
    environment: tx.is_sandbox === false ? 'PRODUCTION' : 'SANDBOX',
    app_user_id: userId,
    product_id: SPRINT_PRODUCT,
    entitlement_ids: [ENTITLEMENT],
    purchased_at_ms: bought,
    // Names the purchase like the webhook does (sprintKey), so its mocks are counted in one place.
    store: tx.store,
    transaction_id: tx.store_transaction_id,
  };
}

/** "Restore" on another account moved the purchase there: move the access too, receiver first. */
function transferUpdates(e: RcEvent, rows: ProfileRow[], now: number) {
  const until = (r: ProfileRow) => (r.is_premium ? (ms(r.premium_until) ?? Infinity) : 0);
  const to = uuids(e.transferred_to);
  const from = rows.filter((r) => uuids(e.transferred_from).includes(r.id) && !to.includes(r.id) && until(r) > now);
  if (!from.length) return [];
  const best = from.reduce((a, b) => (until(b) > until(a) ? b : a));
  // The key travels with the purchase, so the receiver continues the sender's mock count.
  const { is_premium, premium_until, plan, sprint_started_at, sprint_key } = best;
  return [
    ...rows
      .filter((r) => to.includes(r.id) && until(r) < until(best))
      .map((r) => ({ id: r.id, update: { is_premium, premium_until, plan, sprint_started_at, sprint_key: sprint_key ?? null } as ProfileUpdate })),
    ...from.map((r) => ({ id: r.id, update: REVOKED })),
  ];
}
