import { create } from 'zustand';
import type { Effect } from '@/data/schemas/narrative';
import type { Mission } from '@/data/schemas/mission';
import type { Photo } from '@/data/schemas/photo';
import { applyEffects, type FlagMap } from '@/narrative/flags/applyEffects';
import type { MissionProgressMap } from '@/narrative/missions/missionLogic';
import { advanceNarrative } from './advanceNarrative';
import type { FlagValue } from '@/shared/types/primitives';

/** Narrative state that is saved. */
export interface NarrativeSnapshot {
  flags: FlagMap;
  missions: MissionProgressMap;
  discoveredEvidenceIds: string[];
  photos: Photo[];
}

interface NarrativeStore extends NarrativeSnapshot {
  setFlag: (key: string, value: FlagValue) => void;
  applyEffects: (effects: readonly Effect[]) => void;
  discoverEvidence: (id: string) => void;
  addPhoto: (photo: Photo) => void;
  /** Re-evaluates missions against current flags and applies the effects of anything that completes. */
  advanceMissions: (missions: readonly Mission[]) => { activated: string[]; completed: string[] };
  replace: (snapshot: NarrativeSnapshot) => void;
  reset: () => void;
}

const EMPTY_SNAPSHOT: NarrativeSnapshot = {
  flags: {},
  missions: {},
  discoveredEvidenceIds: [],
  photos: [],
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
  addPhoto: (photo) => {
    set((state) => ({ photos: [...state.photos, photo] }));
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
      photos: snapshot.photos,
    });
  },
  reset: () => {
    set(EMPTY_SNAPSHOT);
  },
}));

/** Reads the current narrative state as a plain snapshot, for saving and for the mechanics. */
export function currentNarrativeSnapshot(): NarrativeSnapshot {
  const state = useNarrativeStore.getState();
  return {
    flags: state.flags,
    missions: state.missions,
    discoveredEvidenceIds: state.discoveredEvidenceIds,
    photos: state.photos,
  };
}
