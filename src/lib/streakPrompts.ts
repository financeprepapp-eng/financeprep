import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';

import { dayKey } from '@/lib/date';
import { streakAtRisk, useProgress } from '@/store/progress';

/** Shows the freeze screen when one saved the streak, or the danger screen once in the evening. */
function check() {
  const s = useProgress.getState();
  if (s.spendFreezes()) {
    s.markRiskShown(); // One full-screen message per visit is enough.
    router.push({ pathname: '/streak', params: { scene: 'freeze' } });
    return;
  }
  const today = dayKey();
  if (s.riskShownOn !== today && streakAtRisk(s.streak, today, new Date().getHours())) {
    s.markRiskShown();
    router.push({ pathname: '/streak', params: { scene: 'risk' } });
  }
}

/** Runs the check when the learn tab gets focus and when the app returns to the foreground there. */
export function useStreakPrompts() {
  useFocusEffect(
    useCallback(() => {
      check();
      const sub = AppState.addEventListener('change', (state) => state === 'active' && check());
      return () => sub.remove();
    }, [])
  );
}
