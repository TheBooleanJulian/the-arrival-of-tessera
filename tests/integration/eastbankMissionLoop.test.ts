import { afterEach, describe, expect, it } from 'vitest';
import { MISSIONS } from '@/data/content/missions';
import { connectMissionEvents } from '@/narrative/missions/connectMissionEvents';
import { createMissionProgress } from '@/narrative/missions/missionLogic';
import { useNarrativeStore } from '@/narrative/state/narrativeStore';
import { createEventBus } from '@/shared/events/eventBus';
import type { GameEvents } from '@/shared/events/gameEvents';
import { buildMissionJournal } from '@/narrative/missions/missionJournal';

afterEach(() => useNarrativeStore.getState().reset());

describe('Eastbank Proof of Change integration contract', () => {
  it('activates, records the two phone photographs and completes on return', () => {
    const events = createEventBus<GameEvents>();
    const store = useNarrativeStore.getState();
    store.replace({
      flags: {},
      missions: createMissionProgress(MISSIONS),
      discoveredEvidenceIds: [],
    });
    store.advanceMissions(MISSIONS);
    const disconnect = connectMissionEvents(events, MISSIONS, (event, missions) => {
      useNarrativeStore.getState().handleMissionEvent(event, missions);
    });

    events.emit('narrative.mission-event', {
      event: { type: 'interact', targetId: 'eastbank-resident' },
    });
    events.emit('narrative.mission-event', {
      event: { type: 'photograph', targetId: 'eastbank-old-shopfront' },
    });
    events.emit('narrative.mission-event', {
      event: { type: 'photograph', targetId: 'eastbank-block-courtyard' },
    });
    events.emit('narrative.mission-event', {
      event: { type: 'return', targetId: 'eastbank-resident' },
    });

    const journal = buildMissionJournal(MISSIONS, useNarrativeStore.getState().missions);
    expect(journal[0]?.status).toBe('completed');
    expect(journal[0]?.completedRequiredObjectives).toBe(4);
    disconnect();
    events.clear();
  });

  it('does not complete required objectives from duplicate event delivery', () => {
    const events = createEventBus<GameEvents>();
    useNarrativeStore
      .getState()
      .replace({ flags: {}, missions: createMissionProgress(MISSIONS), discoveredEvidenceIds: [] });
    useNarrativeStore.getState().advanceMissions(MISSIONS);
    const disconnect = connectMissionEvents(events, MISSIONS, (event, missions) => {
      useNarrativeStore.getState().handleMissionEvent(event, missions);
    });

    events.emit('narrative.mission-event', {
      event: { type: 'interact', targetId: 'eastbank-resident' },
    });
    events.emit('narrative.mission-event', {
      event: { type: 'interact', targetId: 'eastbank-resident' },
    });
    const entry = buildMissionJournal(MISSIONS, useNarrativeStore.getState().missions)[0];
    expect(entry?.completedRequiredObjectives).toBe(1);
    expect(entry?.status).toBe('active');
    disconnect();
    events.clear();
  });
});
