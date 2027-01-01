# Agent Workstreams and Parallel Implementation Plan

**Status:** Active coordination baseline  
**Applies to:** `dev` and feature branches derived from the current integration baseline  
**Primary rule:** Parallelise bounded systems work; integrate against stable contracts. Do not parallelise edits to the same files without an explicit owner.

## Goals

1. Make the project independently actionable for multiple coding agents.
2. Complete reusable systems and integration seams before expensive modelling, cinematics or detailed storyboarding.
3. Keep the 27-mission campaign bible as the narrative scope baseline.
4. Preserve desktop and mobile as first-class targets.
5. Keep every workstream independently testable and mergeable.

## Workstream ownership

| ID | Workstream | Owns | Avoid editing | Dependencies | Deliverable |
|---|---|---|---|---|---|
| WS-01 | Runtime lifecycle and composition | Shared lifecycle utilities, engine bootstrap, service ownership, teardown | Narrative content, React screens | Existing event bus and engine shell | Deterministic runtime startup/shutdown |
| WS-02 | Narrative runtime integration | Mission event routing, dialogue orchestration, evidence discovery, narrative snapshot | Save schema unless coordinated | WS-01, Phase 2 foundations | Gameplay events update narrative state |
| WS-03 | Save and persistence | Save repository, metadata, migrations, autosave coordinator, media references | UI presentation | Existing save schema; WS-02 contracts | Reliable local save/load and recovery |
| WS-04 | Player and interaction systems | Player controller interfaces, interactable contracts, interaction routing, input mapping | World art assets | WS-01 | Engine-independent interaction API |
| WS-05 | Photography systems | Capture pipeline, media metadata/blob storage, gig progression, gallery projection | Save schema and narrative store without coordination | WS-02, WS-03 | Camera and gig systems with persistence seam |
| WS-06 | Research and evidence systems | Research records, evidence provenance, hypothesis progression, capability gates | Mission bible narrative canon | WS-02, WS-03 | Testable research progression |
| WS-07 | World runtime and streaming | Chunk lifecycle, asset resolver contracts, scene activation, world interaction boundaries | Authored GLB assets | WS-01, WS-04 | Streaming runtime ready for later content |
| WS-08 | UI shell and accessibility | Shared HUD, dialogue/journal/camera UI contracts, responsive navigation, accessibility | Engine internals | WS-02, WS-04, WS-05 | UI can consume stable system view models |
| WS-09 | Content tooling and validation | Zod content schemas, registry validation, mission/evidence/research lint, fixtures | Narrative authorship decisions | WS-02, WS-06 | CI catches invalid authored content |
| WS-10 | Platform, CI and quality | CI, browser/device profiles, performance budgets, test automation, release checks | Gameplay feature implementation | All workstreams incrementally | Reproducible quality gates |

## Dependency order

```mermaid
flowchart TD
  A[WS-01 Runtime lifecycle] --> B[WS-02 Narrative integration]
  A --> D[WS-04 Player and interaction]
  A --> G[WS-07 World runtime]
  B --> C[WS-03 Save and persistence]
  B --> E[WS-05 Photography]
  C --> E
  B --> F[WS-06 Research and evidence]
  C --> F
  B --> H[WS-08 UI and accessibility]
  D --> H
  E --> H
  F --> I[WS-09 Content validation]
  B --> I
  G --> J[Vertical slice integration]
  D --> J
  H --> J
  C --> J
  I --> J
  J --> K[Heavy modelling and authored campaign production]
```

**Parallel lanes:** WS-01, WS-04, WS-06 schema/content work, WS-09 validation tooling and WS-10 CI can proceed in parallel when contracts are agreed. WS-02 and WS-03 should publish interfaces before WS-05 and WS-08 consume them.

## Milestone backlog

### M1 — Runtime and integration contracts
- [ ] WS-01 lifecycle scope and runtime composition root.
- [ ] WS-02 single narrative event bridge; idempotent event handling.
- [ ] WS-04 typed interactable and interaction-result contracts.
- [ ] WS-09 content registry validation command.
- [ ] WS-10 CI workflow verified on the integration branch.

**Exit:** Runtime can construct and dispose systems deterministically; gameplay events have a documented route into narrative state; all contracts have unit tests.

### M2 — Local persistence and player-facing systems
- [ ] WS-03 local save repository, atomic writes, revision checks and recovery.
- [ ] WS-03 autosave orchestration and slot metadata.
- [ ] WS-05 capture metadata persisted with save slots; media blobs remain separate.
- [ ] WS-05 gig state persisted and gallery projection can resolve media references.
- [ ] WS-08 dialogue, journal and gallery UI consume view models.
- [ ] WS-04 interaction router supports keyboard/mouse/touch through semantic actions.

**Exit:** A test scene can interact, capture, update narrative state, save, reload and render the same state.

### M3 — Vertical slice gameplay systems
- [ ] One complete mission assembled from content data.
- [ ] NPC dialogue, objective tracking, evidence and choice consequences integrated.
- [ ] Camera capture creates a stable photo record and optional evidence record.
- [ ] Autosave/checkpoint and reload tested through interruption.
- [ ] Desktop and mobile controls and UI verified.

**Exit:** 20–30-minute Eastbank slice can be played end-to-end without requiring production-quality art.

### M4 — Content and world production readiness
- [ ] WS-07 world streaming, chunk ownership and disposal tested with representative assets.
- [ ] WS-06 research progression and provenance integrated with save and narrative systems.
- [ ] WS-09 validates all 27 main mission records and side-mission records as they are authored.
- [ ] Asset pipeline, scale, naming, LOD and material budgets documented.
- [ ] Performance budgets and representative device tests established.

**Exit:** The production pipeline can accept authored content and assets without changing core runtime contracts.

### M5 — Campaign and district production
- [ ] Implement main campaign records in mission-bible order.
- [ ] Author recurring cast, relationship arcs and dialogue.
- [ ] Produce Eastbank, then expand district-by-district.
- [ ] Add side missions as character/location bundles.
- [ ] Implement epilogue variants from bounded accumulated state.

**Exit:** Campaign content and environments are complete and validated.

### M6 — Cloud and release
- [ ] Cloud account linking and sync.
- [ ] Conflict resolution, retries and save recovery.
- [ ] Accessibility, localisation readiness, performance and memory profiling.
- [ ] Narrative/scientific review, user testing, privacy and asset-rights review.

**Exit:** Release candidate passes platform, content, save and performance gates.

## Agent handoff protocol

Every agent task must include:
1. **Issue ID and workstream.**
2. **Exact files/directories owned.**
3. **Interfaces consumed and produced.**
4. **Explicit non-goals.**
5. **Acceptance criteria and tests.**
6. **Branch name** using `agent/<issue-id>-<short-topic>`.
7. **Integration target:** open a PR to the agreed integration branch; do not merge without maintainer approval.

Before editing:
- Read this plan, the relevant phase document and current types.
- Check open PRs and recent commits for overlapping work.
- Do not duplicate an existing subsystem.
- If a contract must change, propose it in the issue before broad implementation.

Before handing off:
- Run `npm run verify` and relevant Playwright tests when available.
- Report commands actually run and results; do not claim unrun checks passed.
- Include changed files, known limitations and follow-up issues.
- Keep docs and tests in the same PR as the implementation.

## File ownership and integration rules

- `src/shared/**`: shared contracts only; changes require explicit cross-workstream coordination.
- `src/narrative/**`: narrative runtime and state; WS-02 owns integration.
- `src/systems/save/**`: WS-03 owns; no parallel schema edits without agreement.
- `src/gameplay/photography/**`: WS-05 owns.
- `src/world/**`: WS-07 owns.
- `src/ui/**`: WS-08 owns.
- `src/data/content/**`: content authorship; changes must validate against schemas.
- `docs/MISSION_BIBLE.md`: narrative scope baseline; changes require explicit design rationale.

## Current implementation boundary

Existing code already contains mission/dialogue/evidence foundations, district state, save schema v2, chunk streaming foundations, photography metadata/gig logic/media repository and research progression. The workstreams must extend and integrate those foundations, not replace them.

The immediate priority is code/system readiness in test scenes and fixtures. Do not block systems work on final character models, detailed environment art, cinematics or final dialogue scripts. Use clearly labelled placeholder fixtures and test scenes until the vertical slice contracts are stable.
