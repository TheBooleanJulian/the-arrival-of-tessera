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

### Dialogue runtime

- Added runtime node entry and option selection helpers.
- Options are gated by recursive flag conditions and discovered evidence requirements.
- Hidden options cannot be selected through the runtime API.
- Node and option effects are applied in deterministic order (current-node entry, selected option, destination-node entry).
- Added unit coverage for evidence gating, flag gating, effect ordering and terminal transitions.

### Continuous integration

- Added a GitHub Actions workflow on pull requests and pushes to `dev`/`main`.
- CI runs `npm ci` followed by `npm run verify` (typecheck, lint, formatting, unit tests and production build).

## Not yet complete

- No gameplay interaction or phone-camera system emits these semantic events in the current technical test scene. The dialogue runtime is available as a pure narrative service but is not yet mounted in a player-facing dialogue UI.
- Evidence discovery is not yet wired to actual camera capture or testimony interactions.
- Relationship and district changes are not yet available as dialogue/choice effects; the current generic effect schema still changes narrative flags only.
- Journal read models exist, but the player-facing journal UI is not yet integrated.
- Autosave scheduling and full save orchestration remain separate follow-up work.
- No end-to-end browser test yet exercises the mission in a playable Eastbank environment.

## Validation

Added unit coverage for schema validation, event-driven progression, optional objectives, mission-store integration, evidence journal filtering, relationship boundaries, district state, and save adapters. GitHub Actions is not configured in the repository at the time of this change; run `npm run verify` and `npm run test:e2e` locally before treating this phase as validated.


## Implementation update — 2027-01-02

**Phase 2 integration milestone: `0.3.0-alpha.1` — work started.**

- Added a central content-registry validator over the existing character, district, evidence and mission catalogues.
- Added cross-reference checks for mission character/location references, photograph objective targets and evidence district references.
- Added duplicate-ID diagnostics and an explicit dependency-graph validation API for unknown mission references and cycles. The current authored catalogue has no mission-to-mission dependency graph yet; the validator does not infer dependencies from arbitrary narrative flags.
- Added a command-line validation entry point and unit fixtures for valid content, duplicate IDs, missing references and dependency cycles.

**Remaining Phase 2 work:** integrate relationship and district effects into narrative choices, mount the dialogue runtime in the player-facing UI, add a journal UI, formalise mission dependency data when authored, and complete save/autosave interruption testing. The validation command and tests still require CI execution before this workstream can be considered verified.
