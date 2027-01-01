# Technical Specification — The Arrival of Tessera

## Baseline stack
TypeScript, Three.js, React, Vite, Rapier, Zustand, Zod, Vitest, Playwright, IndexedDB and Supabase (optional cloud service).

## Engineering standards
- TypeScript strict mode.
- ESLint and formatter configured at project start.
- No `any` in production code without documented justification.
- Runtime-validate external, persisted and authored data.
- Use stable IDs for narrative content, entities and save records.
- Separate simulation/update code from rendering.
- Avoid global mutable singletons except controlled service registries.
- Add tests for state transitions and save migrations.

## Rendering and performance
- Desktop browser is the first optimisation target; preserve responsive input and UI for other devices.
- Aim for 60 FPS on capable desktop hardware and a graceful lower-performance mode. Treat this as a target, not a guarantee.
- Use glTF/GLB for 3D assets where practical.
- Establish texture, polygon, draw-call and memory budgets during the vertical slice.
- Use LOD, frustum culling, instancing and district streaming where appropriate.
- Avoid loading all five districts at once.
- Keep post-processing restrained and scalable.

## Physics and animation
- Rapier for collision, character grounding and simple physical interactions.
- Three.js AnimationMixer for skeletal and object animation.
- Keep character movement controller independent of UI and narrative logic.
- Use a fixed or semi-fixed physics timestep and interpolate rendering.

## Input
Create an input abstraction for keyboard/mouse and later gamepad/touch. Gameplay actions should not directly depend on specific key codes. Support remapping where feasible.

## Audio
Use Web Audio API and Three.js audio integration where appropriate. Centralise music, ambience, dialogue and SFX routing. Respect browser autoplay restrictions; begin audio after user interaction.

## Content data
Use Zod schemas for dialogue, mission, item, district, character and configuration data. Validate at build time and in tests. Keep narrative text in data files rather than JSX components.

## Save data
See `SAVE_SYSTEM.md`. Local IndexedDB is the default. Cloud save is optional and must not be required to start or continue a guest game.

## Testing
- Unit: schemas, reducers, conditions, event handling, save migrations and calculations.
- Integration: dialogue progression, evidence unlocks, mission completion, district-state effects and save/load.
- E2E: first launch, guest start, local save, reload/resume, camera capture, dialogue choice and cloud sign-in flow when configured.
- Performance: district load, sustained traversal, memory after repeated district transitions.

## Security and privacy
- Never store authentication secrets in client source.
- Use Supabase Row Level Security for user-owned cloud saves.
- Do not upload photographs or personal data to cloud storage without a clear product requirement and user-facing disclosure.
- Do not put access tokens or personal data in logs.
- Treat imported save files as untrusted input and validate them.

## Definition of done for a feature
A feature is done when its behaviour is implemented, content is validated, relevant tests pass, failure states are handled, accessibility has been considered, and documentation is updated where architecture or player-facing behaviour changes.
