import { describe, expect, it } from 'vitest';
import { DEFAULT_INPUT_BINDINGS } from '@/data/config/defaultBindings';
import { ACTION_IDS } from '@/data/schemas/input';
import { rebindAction, resolveHeldActions } from '@/engine/input/bindings';
import { CHARACTERS, PLAYER_CHARACTER_ID } from '@/data/content/characters';
import { CharacterListSchema } from '@/data/schemas/character';
import { EvidenceListSchema } from '@/data/schemas/evidence';
import { MissionListSchema } from '@/data/schemas/mission';
import { DialogueGraphSchema } from '@/data/schemas/dialogue';

describe('input bindings', () => {
  it('binds every action to at least one key by default', () => {
    for (const action of ACTION_IDS) {
      expect(DEFAULT_INPUT_BINDINGS[action].length).toBeGreaterThan(0);
    }
  });

  it('resolves held actions from physical key codes', () => {
    const held = resolveHeldActions(DEFAULT_INPUT_BINDINGS, new Set(['KeyW', 'ShiftLeft']));
    expect([...held].sort()).toEqual(['moveForward', 'sprint']);
  });

  it('rebinds one action without touching the others', () => {
    const rebound = rebindAction(DEFAULT_INPUT_BINDINGS, 'moveForward', ['KeyI']);
    expect(rebound.moveForward).toEqual(['KeyI']);
    expect(rebound.moveBackward).toEqual(DEFAULT_INPUT_BINDINGS.moveBackward);
    expect(DEFAULT_INPUT_BINDINGS.moveForward).toEqual(['KeyW']);
  });

  it('refuses to unbind an action', () => {
    expect(() => rebindAction(DEFAULT_INPUT_BINDINGS, 'sprint', [])).toThrow();
  });
});

describe('authored content schemas', () => {
  it('validates the canon player character with both presentations', () => {
    const joey = CHARACTERS.find((character) => character.id === PLAYER_CHARACTER_ID);
    expect(joey?.name).toBe('Joey Tan');
    expect(joey?.presentations).toEqual(['male', 'female']);
    expect(joey?.homeDistrict).toBe('eastbank');
    expect(joey?.status).toBe('canon');
  });

  it('rejects duplicate character ids', () => {
    const duplicate = [
      { id: 'a', name: 'A', status: 'placeholder' },
      { id: 'a', name: 'B', status: 'placeholder' },
    ];
    expect(CharacterListSchema.safeParse(duplicate).success).toBe(false);
  });

  it('rejects ids that are not lowercase slugs', () => {
    expect(
      CharacterListSchema.safeParse([{ id: 'Joey Tan', name: 'x', status: 'canon' }]).success,
    ).toBe(false);
  });

  it('rejects unknown districts in a character record', () => {
    expect(
      CharacterListSchema.safeParse([
        { id: 'x', name: 'X', status: 'canon', homeDistrict: 'dimension-omega' },
      ]).success,
    ).toBe(false);
  });

  it('requires evidence to have an observation and a known kind', () => {
    const valid = {
      id: 'ev-1',
      status: 'placeholder',
      title: 'Test photograph',
      kind: 'photograph',
      source: 'test fixture',
      observation: 'A ruler on a bench.',
    };
    expect(EvidenceListSchema.safeParse([valid]).success).toBe(true);
    expect(
      EvidenceListSchema.safeParse([{ ...valid, observation: '', kind: 'rumour' }]).success,
    ).toBe(false);
  });

  it('rejects a mission with no objectives', () => {
    expect(
      MissionListSchema.safeParse([{ id: 'm', status: 'placeholder', title: 'M', objectives: [] }])
        .success,
    ).toBe(false);
  });

  it('defaults optional dialogue fields and rejects unknown condition types', () => {
    const graph = {
      id: 'd',
      status: 'placeholder',
      startNodeId: 'start',
      nodes: [{ id: 'start', speaker: null, text: 'Hello.', next: null }],
    };
    const parsed = DialogueGraphSchema.parse(graph);
    expect(parsed.nodes[0]?.options).toEqual([]);

    const bad = {
      ...graph,
      nodes: [
        {
          id: 'start',
          speaker: null,
          text: 'Hello.',
          options: [
            {
              id: 'o',
              text: 'Go',
              next: null,
              conditions: [{ type: 'moonPhase', key: 'x' }],
            },
          ],
        },
      ],
    };
    expect(DialogueGraphSchema.safeParse(bad).success).toBe(false);
  });
});
