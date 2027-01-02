# Technical Specification — The Arrival of Tessera

## 1. Baseline stack

TypeScript, Three.js, React, Vite, Rapier, Zustand, Zod, Vitest, Playwright and IndexedDB. Supabase with Google OAuth is the intended optional cloud-save implementation; cloud functionality must not be advertised as operational until configured and verified.

Use dependency versions recorded in `package-lock.json`. Current implementation choices are listed in `DECISIONS_AND_OPEN_QUESTIONS.md`.

## 2. Engineering standards

- TypeScript strict mode.
- ESLint and formatter configured at project start.
- No `any` in production code without documented justification.
- Runtime-validate external, persisted and authored data.
- Use stable IDs for narrative content, entities and save records.
- Separate simulation/update code from rendering.
- Avoid global mutable singletons except controlled service registries.
- Add tests for state transitions and save migrations.
- Keep desktop and mobile input paths behind semantic action interfaces.

## 3. Platform and responsive requirements

Desktop and mobile are first-class targets from the beginning. Do not treat mobile as a later port.

### Desktop
- Keyboard/mouse is the baseline control scheme.
- UI should support common desktop viewport sizes and window resizing.
- Avoid assuming pointer lock is always available.

### Mobile
- Touch-first movement, camera and interaction controls.
- Respect safe areas, orientation changes and browser viewport resizing.
- Keep text, prompts and touch targets readable and usable.
- Avoid hover-only affordances and keyboard-only progression.
- Prevent browser gestures from unintentionally interrupting core gameplay where platform rules permit.

### Still to be decided
- Supported browser families and minimum versions.
- Minimum desktop and mobile device classes.
- Whether tablets receive a distinct layout.
- Gamepad support and delivery milestone.
- Minimum frame-rate and loading-time acceptance thresholds per device tier.

## 4. Rendering and performance

- Aim for 60 FPS on capable desktop hardware and a graceful lower-performance mode on mobile. These are targets, not guarantees; exact thresholds require owner approval and device testing.
- Use glTF/GLB for 3D assets where practical.
- Establish texture, polygon, draw-call and memory budgets during the vertical slice.
- Use LOD, frustum culling, instancing and district streaming where appropriate.
- Avoid loading all five districts at once.
- Keep post-processing restrained and scalable.
- Profile GPU, CPU, memory and thermal behaviour on representative desktop and mobile devices.
- Provide scalable quality settings rather than assuming one rendering configuration fits all devices.

## 5. Physics and animation

- Rapier for collision, character grounding and selected physical interactions.
- Three.js AnimationMixer for skeletal and object animation.
- Keep character movement controller independent of UI and narrative logic.
- Use a fixed or semi-fixed physics timestep and interpolate rendering.
- Camera collision/occlusion is a known gap in the current foundation and must be addressed before detailed interior production.

## 6. Input

Gameplay consumes semantic actions rather than physical keys or touch events. The input layer should support keyboard/mouse and touch from the vertical-slice stage. Gamepad support remains an open product decision.

Allow configuration of movement, look sensitivity, interaction and accessibility settings. Handle browser focus loss, visibility changes, pointer-lock exit and touch cancellation safely.

## 7. Audio

Use Web Audio API and Three.js audio integration where appropriate. Centralise music, ambience, dialogue and SFX routing. Respect browser autoplay restrictions; begin audio after user interaction. Ensure touch and keyboard users can reach audio controls.

## 8. Content data

Use Zod schemas for dialogue, mission, item, district, character, evidence and configuration data. Validate at build time and in tests. Keep narrative text in data files rather than JSX components.

## 9. Save data

- Local IndexedDB is the default and must work without authentication or network access.
- Cloud save is optional and initially intended to use Google login through the selected cloud service.
- Clearly distinguish local-only progress from confirmed cloud-synced progress.
- Do not treat successful login as proof that a save has synced.
- Validate imported and downloaded save data as untrusted input.
- Preserve existing local progress during account linking and conflict resolution.

See the save-system requirements in `GDD.md` and the implementation decisions in `DECISIONS_AND_OPEN_QUESTIONS.md`. A dedicated `SAVE_SYSTEM.md` may be added when the schema and migration rules are fully specified.

## 10. Testing

### Unit
- Schemas, reducers, conditions, event handling, save migrations and calculations.
- Input action mapping and device-independent gameplay commands.

### Integration
- Dialogue progression, evidence unlocks, mission completion, district-state effects and save/load.
- Local save behaviour with no network.
- Account-linking and cloud conflict behaviour when cloud service is configured.

### End-to-end
- First launch and guest start.
- Local save, reload and resume.
- Keyboard/mouse movement and interaction.
- Touch movement, camera control and interaction on mobile.
- Phone camera capture and evidence journal.
- Dialogue choice and persistence.
- Cloud sign-in and sync flow when configured.

### Performance
- District load and unload.
- Sustained traversal on representative desktop and mobile hardware.
- Memory after repeated district transitions.
- Touch input latency and frame pacing.

## 11. Security and privacy

- Never store authentication secrets in client source.
- Use Supabase Row Level Security for user-owned cloud saves if Supabase remains the chosen provider.
- Do not upload photographs or personal data to cloud storage without a clear product requirement and user-facing disclosure.
- Do not put access tokens or personal data in logs.
- Treat imported save files as untrusted input and validate them.
- Public repository: use GitHub secrets for CI/deployment credentials and scan for accidental secrets before merging.
- Review third-party asset, font, audio and model licences before committing or distributing them.

## 12. Definition of done

A feature is done when its behaviour is implemented, content is validated, relevant tests pass, failure states are handled, desktop/mobile accessibility has been considered, performance is acceptable for the target device tier, and documentation is updated where architecture or player-facing behaviour changes.

## Dependency baseline (foundation, 2027-01-01; touch input added none)

Pinned in `package.json` with `package-lock.json`. Each dependency was either named in the brief or
chosen for a stated need. See `DECISIONS_AND_OPEN_QUESTIONS.md` for the reasons. The touch controls
(2027-01-02) use React and the browser's pointer events, so they add no dependency.

| Package | Version | Purpose |
|---|---|---|
| `three` | 0.188.0 | 3D rendering, scene graph, cameras and geometry |
| `@dimforge/rapier3d-compat` | 0.21.0 | Physics and the kinematic character controller (same package as `straits-run`) |
| `react`, `react-dom` | 19.3.1 | 2D UI only (approved, D17) |
| `zustand` | 5.1.1 | Scoped UI and narrative stores |
| `zod` | 4.6.7 | Runtime validation of content and save data |
| `vite` | 8.4.6 | Development server and production build (approved, D17) |
| `@vitejs/plugin-react` | 6.4.0 | JSX transform for the React shell |
| `typescript` | 6.0.3 | Strict type checking (see D2 for why not 7.x) |
| `vitest` | 5.1.2 | Unit and integration tests in Node |
| `@playwright/test` | 1.66.1 | Browser end-to-end tests: a desktop profile and a Pixel 7 touch profile |
| `fake-indexeddb` | 6.2.9 | IndexedDB in Node tests (dev only) |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-config-prettier`, `globals` | see `package.json` | Linting, including the React hooks rules |
| `prettier` | 3.10.3 | Formatting |
| `@types/three`, `@types/react`, `@types/react-dom`, `@types/node` | see `package.json` | Typings (`@types/node` for the config files only) |

**Deliberately not added:** a UI kit, a state-machine library, an IndexedDB wrapper (`idb`), the Supabase
client (cloud saves are not built), a font package (no font is bundled; Michroma for the title is only proposed, D32) and an audio library
(Web Audio is not built yet). Each is added only when its feature is built.

### Build and test budgets (measured)
- Production bundle: about 5.2 MB minified (1.9 MB gzipped). Most of it is the Rapier compat build,
  which embeds a 3.1 MB WASM as base64. Target for the slice: reduce this, or justify it in the log.
- Warning threshold `build.chunkSizeWarningLimit` is set to 6000 KB so a further jump still warns.
- Test profiles: Chromium at 1280 × 720 (desktop), and Pixel 7 device emulation with touch events
  (mobile). Both use software WebGL. No physical phone or tablet has been tested.
