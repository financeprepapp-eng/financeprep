import { useEffect, useState } from 'react';

import { useAuth } from './auth';
import { useAccessCheck, useStoreAccess } from './purchases';
import { supabase } from './supabase';

/**
 * Premium status. Source of truth is profiles.is_premium, which only the
 * RevenueCat webhook (service role) can change. The store entitlement is
 * also checked so a purchase unlocks right away.
 * `until` is null when access has no end date.
 */
export function usePremium() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const store = useStoreAccess();
  const check = useAccessCheck((s) => s.n);
  // End of access per account as a timestamp (0 = none), so one user's access never shows for another.
  const [profile, setProfile] = useState<{ userId: string; until: number } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    supabase
      .from('profiles')
      .select('is_premium, premium_until')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        // Offline: keep what is known, so a paying user is not locked out mid-session.
        if (error) return setProfile((p) => (p?.userId === userId ? p : { userId, until: 0 }));
        const until = !data?.is_premium ? 0 : data.premium_until ? Date.parse(data.premium_until) : Infinity;
        setProfile({ userId, until });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, check]);

  if (!userId) return { active: false, loading: false, until: null };
  const mine = profile?.userId === userId ? profile : null;
  const until = Math.max(mine?.until ?? 0, store.until);
  const active = until > Date.now();
  return { active, loading: !active && (!mine || store.loading), until: active && until !== Infinity ? new Date(until) : null };
}
