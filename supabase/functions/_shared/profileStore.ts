// Writes purchase updates to profiles. Shared by revenuecat-webhook and sync-purchases.
// The client is typed loosely, so this file needs no npm import.
import type { ProfileRow, ProfileUpdate } from './revenuecat.ts';

export const PROFILE_COLUMNS = 'id, is_premium, premium_until, plan, sprint_started_at, sprint_key, rc_event_at';

/**
 * Applies the updates in order. Each one only succeeds if the purchase state is still the one the
 * decision was based on, so a purchase and a refund handled at the same time can't overwrite each
 * other. Returns an error text; the caller answers 500 and the event is tried again.
 */
export async function applyUpdates(
  // deno-lint-ignore no-explicit-any
  admin: any,
  rows: ProfileRow[],
  updates: { id: string; update: ProfileUpdate }[]
): Promise<string | null> {
  for (const { id, update } of updates) {
    const row = rows.find((r) => r.id === id);
    if (!row) return 'row missing';
    let q = admin.from('profiles').update(update).eq('id', id).eq('is_premium', row.is_premium);
    for (const col of ['sprint_started_at', 'rc_event_at'] as const) {
      const v = row[col];
      q = v ? q.eq(col, v) : q.is(col, null);
    }
    const { data, error } = await q.select('id');
    if (error) return error.message;
    if (!data?.length) return 'profile changed meanwhile';
  }
  return null;
}
