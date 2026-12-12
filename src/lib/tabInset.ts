import { useBottomTabBarHeight } from 'expo-router/tabs';

import { useGlass } from '@/components/Glass';

/** Bottom padding a tab screen needs so its last row isn't hidden under the floating glass tab bar. */
export function useTabBarInset(): number {
  const height = useBottomTabBarHeight();
  return useGlass() ? height : 0;
}
