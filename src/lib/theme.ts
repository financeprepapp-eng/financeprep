import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_PALETTE, PALETTE_IDS, type PaletteId } from '@/theme/palettes';
import type { Scheme } from '@/theme';

export { PALETTE_IDS, type PaletteId };

export type ThemeChoice = 'system' | Scheme;
export const THEME_CHOICES: ThemeChoice[] = ['system', 'light', 'dark'];

type ThemeState = {
  choice: ThemeChoice;
  setChoice: (c: ThemeChoice) => void;
  /** Color theme (see src/theme/palettes.ts). */
  palette: PaletteId;
  setPalette: (p: PaletteId) => void;
};

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      choice: 'system',
      setChoice: (choice) => set({ choice }),
      palette: DEFAULT_PALETTE,
      setPalette: (palette) => set({ palette: PALETTE_IDS.includes(palette) ? palette : DEFAULT_PALETTE }),
    }),
    {
      name: 'financeprep-theme',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      // v1 introduced the tower look: everyone starts in its own colors, the other themes stay selectable.
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<ThemeState>;
        return (version < 1 ? { ...state, palette: DEFAULT_PALETTE } : state) as ThemeState;
      },
    }
  )
);

/** The scheme to show: the user's choice, or the device setting for "system". */
export function useResolvedScheme(): Scheme {
  const choice = useThemeStore((s) => s.choice);
  const device = useColorScheme();
  if (choice !== 'system') return choice;
  return device === 'dark' ? 'dark' : 'light';
}
