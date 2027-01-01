import { CharacterListSchema, type Character } from '../schemas/character';
import { parseContent } from '../schemas/common';

/**
 * Validated at import time. A malformed entry fails the app at boot, not in the middle of play.
 * Only canon facts belong here. Supporting cast is TBD (CHARACTER_BIBLE.md) and is not added.
 */
const rawCharacters: unknown = [
  {
    id: 'joey-tan',
    name: 'Joey Tan',
    status: 'canon',
    presentations: ['male', 'female'],
    homeDistrict: 'eastbank',
  },
];

export const CHARACTERS: readonly Character[] = parseContent(
  CharacterListSchema,
  rawCharacters,
  'character content',
);

export const PLAYER_CHARACTER_ID = 'joey-tan';
