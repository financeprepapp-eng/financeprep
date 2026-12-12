// Haptics that follow Apple's HIG "Playing haptics":
// - use each system pattern only for its documented meaning,
// - keep them short and tied to one clear cause,
// - don't overuse them, and let people turn them off (Profile > Haptics).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type HapticsState = { enabled: boolean; setEnabled: (on: boolean) => void };

export const useHapticsStore = create<HapticsState>()(
  persist((set) => ({ enabled: true, setEnabled: (enabled) => set({ enabled }) }), {
    name: 'financeprep-haptics',
    storage: createJSONStorage(() => AsyncStorage),
  })
);

const on = () => Platform.OS !== 'web' && useHapticsStore.getState().enabled;
const play = (p: Promise<void>) => p.catch(() => {});

export const haptics = {
  /** A value changed: picking an answer, a language, a tile. */
  selection() {
    if (on()) play(Haptics.selectionAsync());
  },
  /** A physical-feeling press, e.g. a chunky 3D button sinking into its lip. */
  impact(weight: 'light' | 'medium' | 'soft' = 'light') {
    if (!on()) return;
    const style =
      weight === 'medium'
        ? Haptics.ImpactFeedbackStyle.Medium
        : weight === 'soft'
          ? Haptics.ImpactFeedbackStyle.Soft
          : Haptics.ImpactFeedbackStyle.Light;
    play(Haptics.impactAsync(style));
  },
  /** A task finished well: correct answer, lesson complete. */
  success() {
    if (on()) play(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },
  /** Something needs attention but nothing failed: before a destructive confirm. */
  warning() {
    if (on()) play(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
  },
  /** Something went wrong: wrong answer, failed request. */
  error() {
    if (on()) play(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
  },
};
