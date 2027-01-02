# Save System — Guest-First Hybrid

## Product decision
The game is guest-first. Players can start and play without creating an account. Local browser saves are the default. Optional cloud saves are available through Google login. The game must clearly explain this option without making it feel mandatory.

## Player-facing experience
- On first launch, explain: “Your progress is saved in this browser. Sign in with Google if you want to back up and access your progress through cloud saves.”
- Offer **Continue as Guest** and **Sign in with Google for Cloud Saves** as clear choices.
- Do not imply that guest progress is automatically backed up.
- Show save status in settings or the save screen: Local only, Cloud linked, Sync pending, or Sync issue.
- Remind guest players that clearing browser data or using another browser/device may make local saves unavailable. Offer export backup if implemented.
- Never block play because cloud services are unavailable.

## Storage architecture
- **IndexedDB:** default local save store, supporting structured records and metadata.
- **Supabase Auth:** optional Google OAuth sign-in.
- **Supabase Postgres:** cloud save metadata and versioned save payloads.
- Local save remains usable when offline or signed out.

## Save slots and cadence
Proposed initial model: three manual slots plus autosave. Autosave after mission milestones, chapter transitions and important state changes. Avoid saving during partially applied state transitions. Use atomic writes and maintain a rolling backup.

## Sync and conflict handling
- Never blindly overwrite local or cloud state on login.
- Compare save IDs, timestamps, schema versions and revision numbers.
- If local and cloud saves differ, show a comparison with last-updated information and let the player choose which to keep. A merge should only be attempted if the data model explicitly supports safe field-level merging.
- Record sync status and retry transient failures.
- Cloud upload should be initiated only after the player opts into sign-in/cloud saving.

## Version history

- **Version 1:** the starting contract, with mission ids and photograph ids.
- **Version 2 (0.3.0-alpha.1):** adds `missionProgress`, the status and completed objective ids of each mission. The migration from version 1 adds an empty progress map and keeps everything else. Photographs stay as `photographIds`; their image bytes and metadata live in the media repository (D31).

## Suggested save payload

```ts
interface GameSave {
  schemaVersion: number;
  gameVersion: string;
  saveId: string;
  slotId: string;
  accountId: string | null;
  createdAt: string;
  updatedAt: string;
  revision: number;
  player: {
    name: "Joey Tan";
    presentation: "male" | "female";
    districtId: string;
    locationId: string;
    position: [number, number, number];
  };
  progression: {
    chapterId: string;
    completedMissionIds: string[];
    activeMissionIds: string[];
  };
  missionProgress: Record<string, { status: string; completedObjectiveIds: string[] }>;
  narrativeFlags: Record<string, boolean | number | string>;
  relationships: Record<string, Record<string, number | string>>;
  districtStates: Record<string, Record<string, number>>;
  discoveredEvidenceIds: string[];
  photographIds: string[];
  settings: Record<string, unknown>;
}
```

The schema is a starting contract, not a final immutable model. Validate it with Zod and migrate between versions explicitly. Avoid storing large image blobs in the main save payload; store local media separately with metadata and quotas.

## Export and import
Provide JSON export/import as a portable backup if feasible. Validate imported files, show the source and timestamp, and require confirmation before replacing a slot. Never execute content from imported files.

## Persistence caveats
Browser storage can be cleared, evicted or unavailable in private browsing contexts. Request persistent storage where supported, but do not promise permanent retention. Communicate the difference between local browser storage and cloud backup accurately.

## Acceptance criteria
1. Guest can start, save, close and resume in the same browser.
2. Guest can play without network access after the game has loaded.
3. Cloud sign-in is optional and clearly explained.
4. Signing in never silently overwrites a newer save.
5. Cloud failure does not destroy local progress.
6. Save schema migrations are tested.
