# Production Roadmap — The Arrival of Tessera

## Phase 0 — Foundation

- Confirm project repository, package manager and coding conventions.
- Create the Vite + TypeScript + React application.
- Add Three.js renderer lifecycle and a basic scene.
- Add semantic input abstraction for keyboard/mouse and touch.
- Establish responsive UI foundations and safe-area handling.
- Add logging, linting, tests and CI.
- Establish asset naming, scale and import conventions.
- Keep documentation in sync with approved decisions.

**Exit:** clean app boot on desktop and mobile browsers, deterministic development workflow, automated checks and a basic input test on both device classes.

## Phase 1 — Vertical slice (20–30 minutes)

Build one small Eastbank area and a limited route into a public location.

- Joey selectable presentation and basic third-person controller.
- Desktop keyboard/mouse and mobile touch controls.
- One residential interior/exterior and one street block.
- One NPC with branching dialogue.
- Phone camera interaction and evidence journal entry.
- One subtle Tessera measurement anomaly with investigation steps.
- One meaningful choice that changes a persistent flag or relationship.
- Local IndexedDB save/load and resume.
- Bonsai appears at Joey's home.
- Introduce the copper/ruler motifs only where they naturally fit; exhibition may be represented by a small prototype scene or deferred to a later slice milestone.

**Exit:** complete playable loop on desktop and mobile; stable local save/load; evidence and choice persist across reload; no critical input or UI blockers on either platform.

## Phase 2 — Narrative systems

- Dialogue graph and validation.
- Mission/event system.
- Relationship state and conditions.
- Evidence and journal system.
- District state variables.
- Save migrations and autosave.
- Content validation and narrative test fixtures.

## Phase 3 — World production

- Build the five districts as modular, streamed spaces.
- Establish district-specific visual kits and ambient audio.
- Add recurring locations, including the historical exhibition.
- Add NPC schedules and authored events only where they support narrative.
- Establish performance budgets on desktop and mobile.

## Phase 4 — Photography and side activities

- Mirrorless camera workflow for gigs.
- Commissioned assignments and event access.
- Photo gallery and contextual evidence comparisons.
- Decide whether the mirrorless camera can be carried during free exploration before implementing that behaviour.
- Optional activities that reinforce character and world, not filler.

## Phase 5 — Tessera systems and full narrative implementation

- Implement research and anomaly interactions consistent with `TESSERA_SCIENCE_BIBLE.md`.
- Distinguish measurement, hypothesis, prototype and deployed application in content.
- Introduce spatial engineering and early Tessera-enabled materials applications at a constrained pace.
- Do not implement spatial traversal as an available 2042 capability.
- Implement Prologue and Acts I–V.
- Add supporting cast and relationship arcs.
- Represent faction perspectives and internal disagreements.
- Implement branching consequences and epilogue variants.
- Progress motifs across acts.

## Phase 6 — Cloud saves and platform hardening

- Configure cloud service and security policies.
- Implement Google OAuth flow.
- Implement account linking without overwriting guest progress.
- Add conflict resolution UI and sync retry.
- Clearly communicate local/cloud save status.
- Complete browser compatibility, accessibility and performance testing.

## Phase 7 — Polish and release

- Cinematics, animation, lighting, audio and localisation readiness.
- Narrative consistency and scientific-premise review.
- Performance and memory profiling on desktop and mobile.
- Save corruption and migration testing.
- User testing for onboarding, controls, story comprehension and cloud-save clarity.
- Asset rights and privacy review.

## Production gates

- Do not expand to all districts before the vertical slice proves the core loop.
- Do not add a complex city simulation.
- Do not integrate cloud sync before local saves are reliable.
- Do not create large quantities of final art before the visual target and asset pipeline are validated.
- Do not present spatial traversal as an available 2042 capability.
- Do not treat mobile as a later port; test it from the vertical-slice stage.

## Status (2027-01-02)

**Phase 0: mostly done.**
- Done: package manager and conventions (npm, D1); Vite, TypeScript and React app; Three.js renderer lifecycle and a basic scene; action-based input for keyboard, mouse and touch (D6, D24); linting, formatting, unit, integration and browser tests; clean boot and a basic input test on a desktop profile and a Pixel 7 touch profile; docs kept in sync.
- Partly done: responsive UI foundations and safe-area handling are in the CSS (`viewport-fit=cover`, `env(safe-area-inset-*)`, `100dvh`). They are checked only in emulation, not on a phone with a notch.
- Not done: CI (GitHub Actions) is not configured, so checks run locally only; logging is console output only; the asset naming, scale and import conventions are not written down; no physical phone or tablet has been tested.

**Phase 1: started, not complete.**
- Done, in the technical test scene only: third-person movement with collision, the orbit camera, touch movement, look and zoom on the phone profile, and the save data architecture.
- Not started: Eastbank geometry, Joey's presentation choice in play, one NPC with dialogue, phone capture and evidence journal, the anomaly, the consequential choice, and local save and load wired into play.

**Phase 2: core foundations implemented; integration incomplete.**
- Done in code: mission framework, proposed Proof of Change content, evidence catalogue and journal read model, relationship state logic, district state store, narrative/world save adapters, dialogue runtime with flag/evidence-gated options, deterministic flag effects, unit test coverage, and a GitHub Actions verification workflow.
- Not done: connect live gameplay interactions and camera capture to mission/evidence events; mount dialogue runtime in a player-facing UI; author relationship/district choice effects; player-facing journal UI; autosave orchestration; playable Eastbank integration. CI has been added but its first successful run is still pending.
- See `PHASE_2_NARRATIVE_SYSTEMS.md` for the detailed implementation boundary.

**Phase 3: world-production foundations implemented; production environments not complete.**
- Done in code: validated district/chunk metadata, starter manifests for all five districts, cancellable chunk lifecycle manager, primitive district blockout scene target, and unit tests for manifest and streaming lifecycle.
- Not done: production Eastbank geometry and route, modular GLB kits, real chunk asset/collider assembly, interiors, NPCs, lighting/audio, camera collision, physical-device profiling and memory/performance budgets. The blockout scene is a visual placeholder, not a playable district.

**Phases 4 to 7:** not started.

Exit criteria for Phase 1 are not met. Do not treat the test scene as the vertical slice.


### Additional status update (2027-01-02, implementation pass)

**Phase 3 — further foundations added; still not complete.**
- Added an injected chunk scene assembler that resolves authored asset keys, installs Three.js objects, registers fixed Rapier collider proxies and disposes both GPU and physics resources on unload or failed installation.
- District blockout scenes now include ground/building collision proxies and restore the previous scene background when unloaded.
- Still outstanding: authored Eastbank route and modular GLB assets, player/camera integration and traversal verification, interiors, NPCs, traffic/transit, ambient audio, camera occlusion, and representative physical-device profiling. The current scene target is still a blockout, not a finished navigable Eastbank slice.

**Phase 4 — initial photography foundations started.**
- Added validated photo-capture metadata, camera source and optional exposure metadata.
- Added validated photography gig briefs and objective requirements.
- Added pure gig acceptance/progression logic with subject and camera-source matching.
- Added a newest-first gallery projection that references media keys without copying image bytes.
- Still outstanding: in-world camera UI and capture flow, media blob repository and retention/quota policy, evidence/mission integration, gig board/client interactions, reward persistence and gallery UI. Mirrorless-camera free-exploration carry remains an owner decision and is intentionally unresolved.
- See `PHASE_4_PHOTOGRAPHY.md` for the implementation boundary.


### Further status update (2027-01-02)

**Phase 4 — capture/media foundations expanded; not complete.**
- Added an IndexedDB photo-media repository for image blobs, separate from JSON save metadata, with CRUD/list operations and a per-photo size guard.
- Added a canvas capture service that stores a capture before emitting a semantic photograph mission event.
- Added media repository tests.
- Still outstanding: in-world camera/viewfinder UI, aggregate quota and retention policy, save metadata integration, narrative-store/evidence integration, gig board/client interactions, reward persistence and gallery UI.

**Phase 5 — started.**
- Added research schemas for records, hypotheses and capability maturity.
- Added pure progression rules requiring reviewed evidence and independent sources before hypothesis acceptance.
- Prevented future-research capabilities from being marked available in 2042.
- Added unit tests for research progression and traversal restrictions.
- Added a populated campaign mission bible and Phase 5 implementation plan.
- The campaign bible is a proposed design baseline, not canon-approved content; most missions are design briefs and not yet implemented in game data.


## Parallel implementation update (2027-01-02)

The agent-ready dependency plan is now documented in [AGENT_WORKSTREAMS.md](./AGENT_WORKSTREAMS.md). It defines ten workstreams, ownership boundaries, dependency order, integration gates and handoff requirements.

**Active GitHub work items**
- #3 WS-01 Runtime composition root and deterministic teardown.
- #4 WS-02 Gameplay-to-narrative event and evidence integration.
- #5 WS-03 Local save repository and autosave coordinator.
- #6 WS-04 Typed player interaction registry and routing.
- #7 WS-05 Photography persistence and gig integration.
- #8 WS-06 Research progression and evidence provenance persistence.
- #9 WS-07 Content registry and validation command.
- #10 WS-08 Player-facing dialogue, journal and mission UI adapters.
- #11 WS-09 CI, browser regression and performance budgets.

**Initial systems implementation on `feature/parallel-systems-foundation`**
- Added `DisposalScope`, a shared lifecycle primitive for deterministic reverse-order cleanup, idempotent disposal, unregistering callbacks and immediate cleanup of resources registered after shutdown.
- Added unit tests for normal disposal, repeated disposal, late registration, unregistering, aggregate cleanup errors and owned resources.
- Added the agent workstream and milestone plan.
- This is an initial systems foundation, not a completed runtime composition root. Validation has not yet been executed in a local runtime.

**Parallelisation guidance**
- Systems agents may work on separate branches against the agreed contracts.
- WS-03 owns save schema changes; WS-05 and WS-06 must coordinate persistence fields with WS-03 rather than independently editing save schema.
- WS-02 owns narrative event routing; gameplay systems publish semantic events rather than mutating narrative stores directly.
- World and interaction work should use placeholder/test scenes until the vertical slice contracts are stable.
- Do not start large-scale modelling or full campaign storyboarding as a prerequisite for these systems milestones.


### Phase 1 implementation update (2027-01-02)

**Eastbank greybox proof-of-concept is now wired in code; verification is pending.**
- Boot target changed from the isolated DevTestScene to a primitive Eastbank blockout.
- The starter blockout is loaded through the existing ChunkStreamer and ChunkSceneAssembler.
- Added walkable residential blocks, elevated connector, shopfront, courtyard, primitive trees/bench, and placeholder Joey/resident capsules.
- Added semantic E interaction on desktop and an Interact button on touch.
- Wired resident interaction, phone canvas capture, evidence discovery, Proof of Change mission progression and a contextual mission HUD.
- Wired the existing IndexedDB save store for narrative progress and photograph IDs; photo blobs remain in the separate media repository.
- Added mission event integration tests and updated browser test expectations.

**Phase 1 remains in progress.** The first CI attempt reached ESLint and failed on three `require-await` violations; this is a code-quality failure, not a dependency-install failure. A follow-up branch removes those unnecessary async wrappers and aligns the CI Node runtime with the installed dependency engine requirements. The full mission sequence still requires automated and manual desktop/mobile verification. This is a greybox prototype, not production modelling. Production meshes, materials, animation and visual polish are deferred to Phase 3A.


## Versioning and release gates

The project follows Semantic Versioning with prereleases during development. Use `MAJOR.MINOR.PATCH-alpha.N` for active implementation, `-beta.N` for feature-complete validation, and `-rc.N` for release candidates. Before 1.0.0, breaking save/schema/runtime changes increment MINOR; compatible fixes increment PATCH.

| Version | Milestone | Gate |
| --- | --- | --- |
| 0.1.0 | Engine and systems foundation | Initial technical foundation |
| 0.2.0-alpha.1 | Eastbank greybox integration | Integrated prototype; CI/browser verification pending |
| 0.2.0-beta.1 | Phase 1 vertical-slice candidate | Mission loop, evidence, choice and save/load verified on desktop and mobile |
| 0.2.0 | Phase 1 vertical-slice milestone | All acceptance and regression gates pass |
| 0.3.0-alpha.1 | Phase 2 narrative integration | Runtime composition, content validation, journal/dialogue UI and autosave integration |
| 0.4.0-alpha.1 | Phase 3A world production | Validated asset pipeline and first production Eastbank kit |
| 0.5.0-alpha.1 | Phase 4 photography integration | Metadata persistence, gallery, gig loop and retention policy |
| 0.6.0-alpha.1 | Phase 5 campaign integration | Research runtime, authored discovery missions and persistent choice consequences |

These are planned identifiers, not claims that gates have passed. Keep `package.json` and `package-lock.json` versions aligned, maintain a dated changelog entry, and create Git tags only after the corresponding gate passes. Current prerelease on this work branch: **0.3.0-alpha.1**. This is an integration prerelease, not a verified Phase 2 release; no stable 0.3.0 tag is authorised yet.
