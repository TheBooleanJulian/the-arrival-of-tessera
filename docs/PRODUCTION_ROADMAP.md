# Production Roadmap — The Arrival of Tessera

## Phase 0 — Foundation
- Confirm project repository, package manager and coding conventions.
- Create the Vite + TypeScript + React application.
- Add Three.js renderer lifecycle and a basic scene.
- Add input abstraction, logging, linting, tests and CI.
- Establish asset naming, scale and import conventions.
- Keep documentation in sync with approved decisions.

**Exit:** clean app boot, deterministic development workflow, automated checks.

## Phase 1 — Vertical slice (20–30 minutes)
Build one small Eastbank area and a limited route into a public location.
- Joey selectable presentation and basic third-person controller.
- One residential interior/exterior and one street block.
- One NPC with branching dialogue.
- Phone camera interaction and evidence journal entry.
- One subtle Tessera anomaly with investigation steps.
- One meaningful choice that changes a persistent flag or relationship.
- Local IndexedDB save/load and resume.
- Bonsai appears at Joey's home; exhibition can be represented by a small prototype scene or deferred to a later slice milestone.

**Exit:** a complete playable loop, stable save/load, evidence and choice persist across reload.

## Phase 2 — Narrative systems
- Dialogue graph and validation.
- Mission/event system.
- Relationship state and conditions.
- Evidence and journal system.
- District state variables.
- Save migrations and autosave.

## Phase 3 — World production
- Build the five districts as modular, streamed spaces.
- Establish district-specific visual kits and ambient audio.
- Add recurring locations, including the historical exhibition.
- Add NPC schedules and authored events only where they support narrative.

## Phase 4 — Photography and side activities
- Mirrorless camera workflow for gigs.
- Commissioned assignments and event access.
- Photo gallery and contextual evidence comparisons.
- Optional activities that reinforce character and world, not filler.

## Phase 5 — Full narrative implementation
- Prologue and Acts I–V.
- Supporting cast and relationship arcs.
- Faction perspectives and internal disagreements.
- Branching consequences and epilogue variants.
- Motif progression across acts.

## Phase 6 — Cloud saves and platform hardening
- Supabase project and RLS policies.
- Google OAuth flow.
- Conflict resolution UI and sync retry.
- Local/cloud status communication.
- Browser compatibility, accessibility and performance testing.

## Phase 7 — Polish and release
- Cinematics, animation, lighting, audio and localisation readiness.
- Narrative consistency review.
- Performance and memory profiling.
- Save corruption and migration testing.
- User testing for onboarding, controls, story comprehension and cloud-save clarity.

## Production gates
Do not expand to all districts before the vertical slice proves the core loop. Do not add a complex city simulation. Do not integrate cloud sync before local saves are reliable. Do not create large quantities of final art before the visual target and asset pipeline are validated.
