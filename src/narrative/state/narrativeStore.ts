import { create } from 'zustand';
import type { Effect } from '@/data/schemas/narrative';
import type { Mission } from '@/data/schemas/mission';
import { applyEffects, type FlagMap } from '@/narrative/flags/applyEffects';
import type { MissionProgressMap } from '@/narrative/missions/missionLogic';
import { advanceNarrative } from './advanceNarrative';
import type { FlagValue } from '@/shared/types/primitives';

/** Narrative state that is saved. Evidence and missions are added alongside flags as they are built. */
export interface NarrativeSnapshot {
  flags: FlagMap;
  missions: MissionProgressMap;
  discoveredEvidenceIds: string[];
}

interface NarrativeStore extends NarrativeSnapshot {
  setFlag: (key: string, value: FlagValue) => void;
  applyEffects: (effects: readonly Effect[]) => void;
  discoverEvidence: (id: string) => void;
  /** Re-evaluates missions against current flags and applies the effects of anything that completes. */
  advanceMissions: (missions: readonly Mission[]) => { activated: string[]; completed: string[] };
  replace: (snapshot: NarrativeSnapshot) => void;
  reset: () => void;
}

const EMPTY_SNAPSHOT: NarrativeSnapshot = {
  flags: {},
  missions: {},
  discoveredEvidenceIds: [],
};

export const useNarrativeStore = create<NarrativeStore>()((set, get) => ({
  ...EMPTY_SNAPSHOT,
  setFlag: (key, value) => {
    set((state) => ({ flags: { ...state.flags, [key]: value } }));
  },
  applyEffects: (effects) => {
    set((state) => ({ flags: applyEffects(state.flags, effects) }));
  },
  discoverEvidence: (id) => {
    set((state) =>
      state.discoveredEvidenceIds.includes(id)
        ? state
        : { discoveredEvidenceIds: [...state.discoveredEvidenceIds, id] },
    );
  },
  advanceMissions: (missions) => {
    const { flags, missions: progress, activated, completed } = advanceNarrative(missions, get());
    set({ flags, missions: progress });
    return { activated, completed };
  },
  replace: (snapshot) => {
    set({
      flags: snapshot.flags,
      missions: snapshot.missions,
      discoveredEvidenceIds: snapshot.discoveredEvidenceIds,
    });
  },
  reset: () => {
    set(EMPTY_SNAPSHOT);
  },
}));
