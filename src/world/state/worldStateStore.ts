import { create } from 'zustand';
import {
  DISTRICT_IDS,
  type DistrictId,
  type DistrictState,
  type DistrictVariable,
} from '@/data/schemas/district';
import type { RelationshipDimension, RelationshipMap } from '@/data/schemas/relationship';
import { applyRelationshipDelta } from '@/narrative/relationships/relationshipLogic';
import { applyDistrictDelta } from '@/world/districts/districtState';

export interface WorldStateSnapshot {
  relationships: RelationshipMap;
  districtStates: Record<DistrictId, DistrictState>;
}

interface WorldStateStore extends WorldStateSnapshot {
  changeRelationship: (
    characterId: string,
    dimension: RelationshipDimension,
    delta: number,
  ) => void;
  changeDistrict: (districtId: DistrictId, variable: DistrictVariable, delta: number) => void;
  replace: (snapshot: WorldStateSnapshot) => void;
  reset: () => void;
}

export const INITIAL_DISTRICT_STATES: Record<DistrictId, DistrictState> = {
  eastbank: {
    adoption: 50,
    publicTrust: 50,
    economicHealth: 50,
    socialCohesion: 50,
    infrastructureStability: 50,
  },
  'meridian-central': {
    adoption: 50,
    publicTrust: 50,
    economicHealth: 50,
    socialCohesion: 50,
    infrastructureStability: 50,
  },
  foundry: {
    adoption: 50,
    publicTrust: 50,
    economicHealth: 50,
    socialCohesion: 50,
    infrastructureStability: 50,
  },
  northpoint: {
    adoption: 50,
    publicTrust: 50,
    economicHealth: 50,
    socialCohesion: 50,
    infrastructureStability: 50,
  },
  'old-harbour': {
    adoption: 50,
    publicTrust: 50,
    economicHealth: 50,
    socialCohesion: 50,
    infrastructureStability: 50,
  },
};

export const EMPTY_WORLD_STATE: WorldStateSnapshot = {
  relationships: {},
  districtStates: INITIAL_DISTRICT_STATES,
};

export const useWorldStateStore = create<WorldStateStore>()((set) => ({
  ...EMPTY_WORLD_STATE,
  changeRelationship: (characterId, dimension, delta) => {
    set((state) => ({
      relationships: applyRelationshipDelta(state.relationships, characterId, dimension, delta),
    }));
  },
  changeDistrict: (districtId, variable, delta) => {
    set((state) => ({
      districtStates: {
        ...state.districtStates,
        [districtId]: applyDistrictDelta(state.districtStates[districtId], variable, delta),
      },
    }));
  },
  replace: (snapshot) =>
    set({
      relationships: snapshot.relationships,
      districtStates: snapshot.districtStates,
    }),
  reset: () => set(EMPTY_WORLD_STATE),
}));

/** Ensures a restored snapshot has every district, even if an older test fixture omitted one. */
export function completeDistrictState(
  partial: Partial<Record<DistrictId, DistrictState>>,
): Record<DistrictId, DistrictState> {
  return Object.fromEntries(
    DISTRICT_IDS.map((id) => [id, partial[id] ?? INITIAL_DISTRICT_STATES[id]]),
  ) as Record<DistrictId, DistrictState>;
}
