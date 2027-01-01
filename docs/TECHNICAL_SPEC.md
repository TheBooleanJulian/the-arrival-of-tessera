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

## Dependency baseline (foundation, 2027-01-01)

Pinned in `package.json` with `package-lock.json`. Each dependency was either named in the brief
or chosen for a stated need. See `DECISIONS_AND_OPEN_QUESTIONS.md` for the reasons.

| Package | Version | Purpose |
|---|---|---|
| `three` | 0.188.0 | 3D rendering, scene graph, cameras and geometry (brief) |
| `@dimforge/rapier3d-compat` | 0.21.0 | Physics and the kinematic character controller (brief; same package as `straits-run`) |
| `react`, `react-dom` | 19.3.1 | 2D UI only (brief) |
| `zustand` | 5.1.1 | Scoped UI and narrative stores (brief) |
| `zod` | 4.6.7 | Runtime validation of content and save data (brief) |
| `vite` | 8.4.6 | Development server and production build |
| `@vitejs/plugin-react` | 6.4.0 | JSX transform for the React shell |
| `typescript` | 6.0.3 | Strict type checking (see D2 for why not 7.x) |
| `vitest` | 5.1.2 | Unit and integration tests in Node |
| `@playwright/test` | 1.66.1 | Browser end-to-end tests |
| `fake-indexeddb` | 6.2.9 | IndexedDB in Node tests (dev only) |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-config-prettier`, `globals` | see `package.json` | Linting, including the React hooks rules |
| `prettier` | 3.10.3 | Formatting |
| `@types/three`, `@types/react`, `@types/react-dom`, `@types/node` | see `package.json` | Typings (`@types/node` for the config files only) |

**Deliberately not added:** a UI kit, a state-machine library, an IndexedDB wrapper (`idb`), the Supabase
client (cloud saves are not built), a font package (fonts are not bundled yet) and an audio library
(Web Audio is not built yet). Each is added only when its feature is built.

### Build and test budgets (measured)
- Production bundle: about 5.2 MB minified (1.9 MB gzipped). Most of it is the Rapier compat build,
  which embeds a 3.1 MB WASM as base64. Target for the slice: reduce this, or justify it in the log.
- Warning threshold `build.chunkSizeWarningLimit` is set to 6000 KB so a further jump still warns.
