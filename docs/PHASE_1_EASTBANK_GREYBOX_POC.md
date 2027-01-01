# Phase 1 Proof-of-Concept — Eastbank Greybox

**Scope correction:** Phase 1 does not wait for modelling. It uses primitive boxes, capsules, planes and simple lighting. Final meshes, textures, animation and cinematic staging are Phase 3A production work.

## Target experience

A short, playable Eastbank route that proves the integration loop:

1. Spawn as Joey in a greyboxed residential courtyard.
2. Move with keyboard/mouse or mobile touch controls.
3. Approach a placeholder resident and interact.
4. Receive the Proof of Change request.
5. Photograph two marked subjects using the phone-camera prototype.
6. Return to the resident and complete the mission.
7. See mission/evidence state reflected in the UI and retained by local save/load.

## Greybox layout

- Residential block frontage: 3–5 rectangular building masses, 3–6 storeys.
- Ground-floor shop row and a distinct old shopfront target.
- Central shared courtyard with paving plane, low boundary walls and primitive tree trunks/canopies.
- Walkable connector path between block entrance, shopfront and courtyard.
- Joey: capsule placeholder with a distinct colour.
- Resident: capsule placeholder with simple head sphere and interaction marker.
- Photograph targets: shopfront sign/frontage and courtyard gathering space.
- Collision: fixed Rapier cuboids for ground and building masses; player remains kinematic.

All measurements are metres. Keep routes comfortably navigable and avoid narrow collision gaps.

## Runtime integration

- Game boots Eastbank instead of DevTestScene.
- Reuse PlayerController, OrbitCamera, InputManager, GameLoop, PhysicsWorld and ChunkStreamer.
- A single Eastbank chunk is loaded through ChunkStreamer and ChunkSceneAssembler. Greybox asset resolver returns procedural Three.js primitive objects and collider definitions.
- Interact is a semantic action (default E on desktop; a context action on touch).
- Interaction events are published through GameEventBus. Scene code never mutates narrative store directly.
- Mission event bridge updates narrative state and journal view model.
- Photograph action creates a media record using canvas capture; successful capture publishes photograph event and evidence discovery.
- Returning to resident completes required objectives; optional testimony remains optional.

## Proof-of-concept UI

- Mission title and current objective.
- Contextual interaction prompt.
- Minimal dialogue panel for resident request and return.
- Phone capture affordance when a photo target is in range.
- Evidence count / simple journal panel.
- Debug metrics remain available in development mode but do not obscure play.

## Save acceptance

- New game initialises Joey, Eastbank, mission progress and evidence state.
- Autosave after mission objective changes and completion.
- Reload restores mission progress and discovered evidence.
- Photo blobs remain in the media repository; save JSON contains stable IDs/metadata only.
- A storage failure must be visible and must not silently claim the game was saved.

## Tests and acceptance

- Scene loads and unloads without leaked Rapier bodies, geometries or materials.
- ChunkStreamer loads the Eastbank starter chunk and unloads it on scene disposal.
- Player moves, collides with blockout geometry and remains grounded.
- Interaction range and semantic target routing are tested.
- Proof of Change activates, records resident interaction, both photographs, and return; repeated events do not double-complete objectives.
- Save/load round-trip preserves narrative state.
- Playwright smoke test boots Eastbank and exercises the mission loop at least through initial interaction.
- Verify commands and actual results are reported; do not mark Phase 1 complete until they pass.

## Out of scope

- Production modelling, UVs, textures, bespoke character meshes or animation.
- Final dialogue writing beyond short placeholder lines.
- Full campaign or faction systems.
- Complex traffic, pedestrians, transit simulation or district streaming beyond the starter block.
- Spatial traversal or a fully simulated city.

## Phase boundary

Phase 1 is complete when the above loop works in a greybox on desktop and mobile. Phase 3A replaces placeholder assets and expands world fidelity without changing mission, interaction, save or streaming contracts.


## Implementation status (2027-01-02)

Implemented on `feature/phase-1-eastbank-greybox`:
- Replaced the boot scene with a primitive Eastbank residential blockout.
- Added a streamed Eastbank starter chunk using the existing `ChunkStreamer` and `ChunkSceneAssembler`.
- Added walkable ground, building masses, elevated block connector, shopfront, courtyard, simple trees/bench and placeholder resident/Joey capsules.
- Added E-key and mobile context interaction.
- Wired resident interaction, phone-canvas photo capture, evidence discovery and mission objective progression through the event bus.
- Added a mission objective HUD, contextual prompts and placeholder resident dialogue.
- Wired local save-slot loading and narrative/photo-ID persistence using the existing IndexedDB save store. Photo bytes remain in the separate media repository.
- Added integration coverage for the Proof of Change event sequence and updated desktop/mobile browser expectations.

**Not yet verified:** The branch has not yet run through GitHub Actions. Phase 1 must remain marked in progress until typecheck, lint, format, unit tests, build and Playwright tests pass, and the complete mission loop is exercised in a browser on desktop and mobile.
