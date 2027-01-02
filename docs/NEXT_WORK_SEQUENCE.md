# Next Work Sequence — The Arrival of Tessera

**Planning baseline:** 2027-01-02  
**Current work branch version:** `0.3.0-alpha.1`  
**Status:** implementation in progress; no phase is declared complete by this document.

## Immediate blockers (must be resolved before broad content production)

1. **CI execution and merge order.** PR #19's latest run is reported as `action_required` without a job result. Earlier runs failed on formatting before the latest repair. PR #20 had a separate formatting failure; a formatting repair was pushed. Confirm/re-run both PR checks and resolve any remaining failures before merging in dependency order.
2. **Playable Phase 1 proof.** The Eastbank scene and mission loop exist, but a complete browser playthrough, save/reload test and physical-device pass have not been demonstrated. Current automated CI does not run Playwright.
3. **Runtime composition.** Narrative, world state, research and media systems have contracts and adapters, but not all are restored and connected through one deterministic runtime lifecycle.
4. **Owner decisions.** Confirm whether the mirrorless camera is carried during free exploration; approve the supporting cast/employer and named organisations before writing those content records. Keep these decisions separate from technical work.
5. **Performance evidence.** There is no measured representative mobile frame-time, memory, draw-call or chunk-unload baseline. Do not expand the world or set higher budgets until measured.

## Ordered implementation plan

### Gate A — Stabilise Phase 1 and Phase 2
1. Re-run CI on PR #19 and PR #20 after the formatting commits.
2. Fix typecheck, lint, format, content-validation, unit-test and build failures until clean.
3. Add Playwright coverage for the actual Eastbank resident interaction and mission progression; add deterministic test hooks for photo capture where browser permission/media access would otherwise make tests flaky.
4. Verify save/reload after each objective and after mission completion. Verify missing/corrupt media does not corrupt narrative save data.
5. Exercise keyboard/mouse, touch controls, viewport resize, orientation change and browser reload.
6. Merge PR #19, then PR #20, only after checks pass and review is complete. Do not bypass required workflow approval.

### Gate B — Finish Phase 2 runtime integration
1. Add one runtime composition root owning renderer, physics, input, scene, event bus, narrative/world/research stores, save queue and disposal scope.
2. Restore narrative, world and research snapshots before mission activation; persist each committed state change through a serialised save coordinator.
3. Connect dialogue runtime to player-facing dialogue UI and enforce option gating at the runtime boundary.
4. Add mission journal and evidence journal screens with keyboard and touch navigation.
5. Route authored choice effects through one typed event/effect path to relationships, district state and narrative flags.
6. Add autosave debounce, flush-on-pause/visibility change, bounded retry and safe shutdown flush.
7. Validate content references and migration compatibility in CI.

### Gate C — Phase 3A Eastbank asset pipeline
1. Lock Eastbank route dimensions, chunk boundaries, spawn, interaction volumes and camera clearance using the greybox.
2. Add asset manifest schema and validator; record stable asset IDs, source/licence, metre scale, pivot, collision profile, texture set and LOD.
3. Build an asset preview scene and automated missing-asset diagnostics with greybox fallback.
4. Model only the first Eastbank kit: street/kerb, residential facade, connector, shopfront and courtyard modules.
5. Integrate GLBs through the existing chunk resolver and separate collision proxies.
6. Profile on representative desktop and mobile hardware; measure frame time, memory, draw calls and unload behaviour.
7. Only then expand to interiors, additional Eastbank blocks and other districts.

### Gate D — Phase 4 photography loop
1. Persist validated capture metadata and photo IDs; keep image blobs separate.
2. Add reconciliation for orphaned metadata/media, aggregate quota, retention and deletion semantics.
3. Add thumbnail generation and a gallery UI that loads media lazily.
4. Add phone-camera viewfinder and a permission-independent test capture path.
5. Add one commissioned gig after cast/location approval; persist acceptance, objective progress and rewards.
6. Add contextual evidence comparison. Do not imply that a photograph alone proves a scientific hypothesis.
7. Resolve the mirrorless free-exploration carry decision before implementing that behaviour.

### Gate E — Phase 5 Tessera and campaign
1. Author the initial discrepancy, replication, model and controlled-interaction research records with source provenance and uncertainty.
2. Connect review/acceptance to dialogue and mission events; persist research state through save v3.
3. Implement the first five discovery missions from the Mission Bible as validated data, not only prose briefs.
4. Add one relationship consequence and one district-state consequence with tests.
5. Build a campaign-state projection for the three or four epilogue variants; keep all branches convergent at the intended narrative spine.
6. Review science wording against the Tessera Science Bible. No playable spatial traversal in 2042.

### Gate F — Phase 6 and 7
1. Only after local saves pass corruption, migration, reload and quota tests, configure Supabase security and Google OAuth.
2. Implement guest-to-account linking, conflict resolution, retry and visible sync state.
3. Complete accessibility, localisation readiness, physical-device testing, profiling, narrative QA and asset-rights review.
4. Create release candidates only after all acceptance gates pass.

## Definition of done for every work item

- Implementation is committed and pushed to a named GitHub branch.
- Unit/integration/browser tests are added where behaviour changes.
- `npm run verify` passes in GitHub Actions.
- Docs and changelog are updated.
- Version numbers in package metadata are aligned.
- PR has an explicit base branch and dependency notes.
- No claim of completion without test evidence.
