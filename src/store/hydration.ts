import { useEffect, useState } from 'react';

import { useLocaleStore } from '@/i18n';
import { useThemeStore } from '@/lib/theme';

import { useProgress } from './progress';

export function useHydrated() {
  const stores = [useProgress.persist, useLocaleStore.persist, useThemeStore.persist];
  const all = () => stores.every((s) => s.hasHydrated());
  const [hydrated, setHydrated] = useState(all);
  useEffect(() => {
    const unsubs = stores.map((s) => s.onFinishHydration(() => setHydrated(all())));
    setHydrated(all());
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return hydrated;
}
