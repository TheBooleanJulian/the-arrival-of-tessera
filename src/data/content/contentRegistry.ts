import type { Character } from '@/data/schemas/character';
import type { DistrictWorld } from '@/data/schemas/worldSpace';
import type { Evidence } from '@/data/schemas/evidence';
import type { Mission } from '@/data/schemas/mission';

export interface ContentRegistry {
  characters: readonly Character[];
  districts: readonly DistrictWorld[];
  evidence: readonly Evidence[];
  missions: readonly Mission[];
  /** Explicit mission-to-mission dependencies, keyed by mission ID. */
  missionDependencies?: Readonly<Record<string, readonly string[]>>;
}

export interface ContentDiagnostic {
  code:
    | 'duplicate-id'
    | 'missing-character'
    | 'missing-district'
    | 'missing-evidence'
    | 'missing-mission'
    | 'dependency-cycle';
  recordId: string;
  message: string;
}

export function validateContentRegistry(registry: ContentRegistry): ContentDiagnostic[] {
  const diagnostics: ContentDiagnostic[] = [];
  const characterIds = collectIds(registry.characters, 'character', diagnostics);
  const districtIds = collectIds(registry.districts, 'district', diagnostics);
  collectIds(registry.evidence, 'evidence', diagnostics);
  const missionIds = collectIds(registry.missions, 'mission', diagnostics);
  const evidenceSubjects = new Set(registry.evidence.map((entry) => entry.subjectId ?? entry.id));

  for (const evidence of registry.evidence) {
    if (evidence.locationId && !districtIds.has(evidence.locationId)) {
      diagnostics.push({
        code: 'missing-district',
        recordId: evidence.id,
        message:
          'Evidence location "' +
          evidence.locationId +
          '" does not reference a registered district.',
      });
    }
  }

  for (const mission of registry.missions) {
    for (const characterId of mission.characters ?? []) {
      if (!characterIds.has(characterId))
        diagnostics.push({
          code: 'missing-character',
          recordId: mission.id,
          message: 'Character "' + characterId + '" is not registered.',
        });
    }
    for (const locationId of mission.locations ?? []) {
      if (!districtIds.has(locationId))
        diagnostics.push({
          code: 'missing-district',
          recordId: mission.id,
          message: 'Location "' + locationId + '" is not registered.',
        });
    }
    for (const objective of mission.objectives) {
      if (
        objective.trigger?.type === 'photograph' &&
        !evidenceSubjects.has(objective.trigger.targetId)
      ) {
        diagnostics.push({
          code: 'missing-evidence',
          recordId: mission.id,
          message:
            'Photograph target "' +
            objective.trigger.targetId +
            '" has no evidence record or subject mapping.',
        });
      }
    }
  }

  const dependencies = registry.missionDependencies ?? {};
  for (const [missionId, requiredIds] of Object.entries(dependencies)) {
    if (!missionIds.has(missionId)) {
      diagnostics.push({
        code: 'missing-mission',
        recordId: missionId,
        message: 'Dependency graph contains an unknown mission.',
      });
      continue;
    }
    for (const requiredId of requiredIds) {
      if (!missionIds.has(requiredId))
        diagnostics.push({
          code: 'missing-mission',
          recordId: missionId,
          message: 'Required mission "' + requiredId + '" is not registered.',
        });
    }
  }
  diagnostics.push(...findDependencyCycles(dependencies, missionIds));
  return diagnostics;
}

function collectIds(
  entries: readonly { id: string }[],
  kind: string,
  diagnostics: ContentDiagnostic[],
): Set<string> {
  const ids = new Set<string>();
  for (const entry of entries) {
    if (ids.has(entry.id))
      diagnostics.push({
        code: 'duplicate-id',
        recordId: entry.id,
        message: 'Duplicate ' + kind + ' ID "' + entry.id + '".',
      });
    ids.add(entry.id);
  }
  return ids;
}

function findDependencyCycles(
  dependencies: Readonly<Record<string, readonly string[]>>,
  knownMissionIds: ReadonlySet<string>,
): ContentDiagnostic[] {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const reported = new Set<string>();
  const diagnostics: ContentDiagnostic[] = [];
  const visit = (id: string, path: string[]): void => {
    if (visiting.has(id)) {
      const cycle = [...path.slice(path.indexOf(id)), id].join(' -> ');
      if (!reported.has(cycle)) {
        reported.add(cycle);
        diagnostics.push({
          code: 'dependency-cycle',
          recordId: id,
          message: 'Mission dependency cycle: ' + cycle,
        });
      }
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of dependencies[id] ?? []) {
      if (knownMissionIds.has(dependency)) visit(dependency, [...path, id]);
    }
    visiting.delete(id);
    visited.add(id);
  };
  for (const id of knownMissionIds) visit(id, []);
  return diagnostics;
}
