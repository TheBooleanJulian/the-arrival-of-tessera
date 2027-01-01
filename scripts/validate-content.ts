import { CHARACTERS } from '@/data/content/characters';
import { DISTRICT_WORLDS } from '@/data/content/districtWorlds';
import { EVIDENCE } from '@/data/content/evidence';
import { MISSIONS } from '@/data/content/missions';
import { validateContentRegistry } from '@/data/content/contentRegistry';

const diagnostics = validateContentRegistry({
  characters: CHARACTERS,
  districts: DISTRICT_WORLDS,
  evidence: EVIDENCE,
  missions: MISSIONS,
});

if (diagnostics.length > 0) {
  for (const diagnostic of diagnostics) {
    process.stderr.write(
      '[' + diagnostic.code + '] ' + diagnostic.recordId + ': ' + diagnostic.message + '\\n',
    );
  }
  process.exitCode = 1;
} else {
  process.stdout.write(
    'Content validation passed: ' +
      CHARACTERS.length +
      ' characters, ' +
      DISTRICT_WORLDS.length +
      ' districts, ' +
      EVIDENCE.length +
      ' evidence records, ' +
      MISSIONS.length +
      ' missions.\\n',
  );
}
