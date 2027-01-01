# Phase 2 — Narrative Systems

**Status:** Core data/state foundations implemented; runtime and UI integration remains in progress.

## Scope

Phase 2 implements the narrative systems layer described in `PRODUCTION_ROADMAP.md`: evidence records and journal projection, relationship dimensions, district state, and save/restore adapters. It builds on the Phase 1 mission framework.

## Delivered in this branch

### Evidence

- Evidence records support photographs, observations, documents and testimony.
- Photo records can carry subject, location and capture timestamp metadata.
- Evidence metadata remains separate from image blobs.
- `buildEvidenceJournal` returns only discovered records.
- Proposed Eastbank evidence entries are authored for the Proof of Change mission.

### Relationships

- Four independent bounded dimensions: trust, respect, cooperation and closeness.
- Each dimension ranges from -100 to +100; zero is neutral.
- Changes are clamped, immutable and independent.
- Relationship bands are available for authored conditions. Raw scores are not intended as a player-facing morality meter.
- Disagreement does not automatically imply a trust penalty; authored content chooses which dimension changes.

### District state

- Uses the existing five district variables: adoption, public trust, economic health, social cohesion and infrastructure stability.
- Values remain bounded from 0 to 100.
- Existing pure delta logic is exposed through a Zustand world-state store.
- District state is intended to gate or alter authored scenes, not run a city simulation.

### Persistence

- World-state save adapter serialises relationships and district values into the existing save shape.
- Restore normalises missing relationship dimensions to neutral and fills missing district entries from the current baseline.
- The Phase 1 narrative adapter persists mission objective progress, narrative flags and discovered evidence IDs.

## Proof of Change

The proposed mission definition includes:
- Speak with the requesting resident.
- Photograph the old shopfront.
- Photograph the shared courtyard.
- Optional: record a second resident's memory.
- Return to the requesting resident.

The test exercises the mission store from activation through event-driven completion. The optional objective is deliberately not required. The mission is marked `proposed`, not canon, pending narrative review and the actual Eastbank scene.

## Not yet complete

- No gameplay interaction, phone-camera or dialogue system emits these semantic events in the current technical test scene.
- Evidence discovery is not yet wired to actual camera capture or testimony interactions.
- Relationship and district changes are not yet authored as dialogue/choice effects.
- Journal read models exist, but the player-facing journal UI is not yet integrated.
- Autosave scheduling and full save orchestration remain separate follow-up work.
- No end-to-end browser test yet exercises the mission in a playable Eastbank environment.

## Validation

Added unit coverage for schema validation, event-driven progression, optional objectives, mission-store integration, evidence journal filtering, relationship boundaries, district state, and save adapters. GitHub Actions is not configured in the repository at the time of this change; run `npm run verify` and `npm run test:e2e` locally before treating this phase as validated.
