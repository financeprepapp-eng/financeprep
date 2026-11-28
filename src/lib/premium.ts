import { useEffect, useState } from 'react';

import { useAuth } from './auth';
import { useStorePremium } from './purchases';
import { supabase } from './supabase';

/**
 * Premium status. Source of truth is profiles.is_premium, which only the
 * RevenueCat webhook (service role) can change. The store entitlement is
 * also checked so a purchase unlocks right away.
 */
export function usePremium() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const store = useStorePremium();
  const [state, setState] = useState({ active: false, loading: true });

  useEffect(() => {
    if (!userId) {
      setState({ active: false, loading: false });
      return;
    }
    let cancelled = false;
    supabase
      .from('profiles')
      .select('is_premium, premium_until')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        const until = data?.premium_until ? new Date(data.premium_until) : null;
        const active = !!data?.is_premium && (!until || until > new Date());
        setState({ active, loading: false });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { active: state.active || store, loading: state.loading };
}
