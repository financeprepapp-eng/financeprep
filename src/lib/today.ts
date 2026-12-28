import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { dayKey } from './date';

/**
 * Today's local day (YYYY-MM-DD), kept current: an app left open over midnight or reopened the
 * next morning would otherwise keep showing yesterday's goal, streak and review count.
 */
export function useToday(): string {
  const [day, setDay] = useState(dayKey);
  useEffect(() => {
    const check = () => setDay(dayKey());
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    const timer = setInterval(check, 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  return day;
}
