import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { FlameItem } from '@/lib/arenaUi';

type ArenaLook = { flame: FlameItem | null; setFlame: (flame: FlameItem | null) => void };

/** The flame colour won in the Arena, kept on the device so the streak screen works offline. */
export const useArenaLook = create<ArenaLook>()(
  persist((set) => ({ flame: null, setFlame: (flame) => set({ flame }) }), {
    name: 'financeprep-arena',
    storage: createJSONStorage(() => AsyncStorage),
  })
);
