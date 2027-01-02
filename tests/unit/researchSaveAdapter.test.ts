import { describe, expect, it } from 'vitest';
import { createNewGameSave } from '@/systems/save/newGame';
import { researchStateFromSave, withResearchState } from '@/systems/save/researchSaveAdapter';
import { EMPTY_RESEARCH_STATE } from '@/narrative/research/researchProgression';

describe('research save adapter', () => {
  it('round-trips reviewed records, accepted hypotheses and reached capabilities', () => {
    const save = createNewGameSave({
      saveId: 'research-save',
      slotId: 'slot-1',
      presentation: 'male',
      gameVersion: '0.3.0-alpha.1',
      now: new Date('2027-01-02T00:00:00.000Z'),
    });
    const research = {
      reviewedRecordIds: ['metrology-baseline'],
      acceptedHypothesisIds: ['additional-coordinate-model'],
      reachedCapabilityIds: ['controlled-spatial-interaction'],
    };
    expect(researchStateFromSave(withResearchState(save, research))).toEqual(research);
  });

  it('initialises empty research progress and does not mutate source state', () => {
    const save = createNewGameSave({
      saveId: 'research-empty',
      slotId: 'slot-2',
      presentation: 'female',
      gameVersion: '0.3.0-alpha.1',
      now: new Date('2027-01-02T00:00:00.000Z'),
    });
    const result = withResearchState(save, EMPTY_RESEARCH_STATE);
    expect(save.researchProgress.reviewedRecordIds).toEqual([]);
    expect(result).not.toBe(save);
    expect(researchStateFromSave(result)).toEqual(EMPTY_RESEARCH_STATE);
  });
});
