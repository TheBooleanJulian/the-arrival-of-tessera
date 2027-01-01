# Mission System — Implementation Contract

**Status:** Implemented framework baseline; authored mission catalogue remains separate content work.

## Scope

This module provides validated mission definitions, prerequisite evaluation, required and optional objective tracking, event-driven objective updates, completion effects, and a read-only journal view model. It does not implement a mission HUD or authored Eastbank missions.

## Content contract

Mission definitions use `MissionSchema` and `MissionListSchema` in `src/data/schemas/mission.ts`.

- Stable lowercase slug IDs are required.
- `type` distinguishes `main` and `side`.
- `category` supports personal, photography, work, community, science and faction content.
- `prerequisites` use the existing narrative condition language.
- Each mission must have at least one required objective.
- An objective is completed by a narrative flag condition or a typed gameplay event trigger.
- Optional objectives are tracked but do not prevent mission completion.
- `onStart` and `onComplete` effects are applied once when the corresponding transition occurs.

## Runtime flow

1. Call `advanceMissions(definitions)` after narrative flags change or when a new game loads.
2. Gameplay systems emit `narrative.mission-event` on the shared event bus with a typed `MissionEvent` payload.
3. Connect the event bus with `connectMissionEvents` and route the callback to `useNarrativeStore.getState().handleMissionEvent(event, definitions)`.
4. The store records matching event objectives, advances mission state and applies start/completion effects.
5. Journal and HUD consumers use `buildMissionJournal(definitions, progress)`; this is a read-only projection and does not mutate mission state.

Gameplay systems should emit semantic events (for example, photograph target captured) rather than calling mission internals or referencing journal components.

## Persistence

Save schema v2 adds `missionProgress`, which stores each mission's status and completed objective IDs. `SAVE_MIGRATIONS` migrates v1 saves by adding an empty progress map. The narrative save adapter provides:

- `withNarrativeSnapshot(save, snapshot)` to persist flags, mission progress and discovered evidence.
- `narrativeSnapshotFromSave(save)` to restore the narrative snapshot.

The existing `progression.activeMissionIds` and `completedMissionIds` are maintained as derived compatibility summaries. Objective-level progress is authoritative in `missionProgress`.

## Completion semantics

- A locked mission activates when every prerequisite condition is true.
- An active mission records objective conditions and matching gameplay events.
- All required objectives must be complete for the mission to complete.
- Optional objectives may be completed before or after required objectives while the mission remains active.
- Completed missions never reopen.
- Repeated gameplay events and repeated advancement calls do not duplicate objective completion or completion effects.
- A mission with no required objectives is invalid.

## Current limitations / next work

- Authored mission content is not yet loaded into the application.
- The event channel and adapter exist, but individual gameplay systems still need to emit the relevant semantic events.
- The journal read model exists; the player-facing journal and HUD components are not implemented.
- Time-sensitive availability, partial completion and unavailable states are not yet implemented.
- Mission rewards beyond narrative effects need a dedicated reward/economy contract before they are authored.
- The detailed district consequence model remains separate and should not be embedded in mission code.

## Tests

Unit tests cover schema validation, duplicate IDs, event matching, idempotent event handling, optional objective semantics, journal projection and save adapter round-tripping. Save-format tests cover v1-to-v2 migration.
