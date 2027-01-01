import { create } from 'zustand';
import type { RuntimeStats } from './runtimeStats';

interface DebugStore {
  stats: RuntimeStats | null;
  setStats: (stats: RuntimeStats | null) => void;
}

/** Holds the latest throttled engine snapshot for the dev HUD. */
export const useDebugStore = create<DebugStore>()((set) => ({
  stats: null,
  setStats: (stats) => {
    set({ stats });
  },
}));
