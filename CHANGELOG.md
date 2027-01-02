# Changelog

Versions follow [Semantic Versioning](https://semver.org). Each release entry matches `version` in `package.json`; a test checks this. Before 1.0.0, breaking save or runtime changes raise the minor number.

## 0.3.0-alpha.1 (unreleased)

### Added

- Main menu, settings, credits, pause and the first-launch explanation come from the shared TBJ shell (v1.1.0, unmodified copy in `public/shell/`). The shell also asks for landscape on phones.
- New game asks for Joey's presentation (male or female) before play starts.
- Fullscreen and landscape lock when play starts, as in Straits Run. Leaving fullscreen pauses the game.
- Save slots: three manual slots and an autosave, in this browser's IndexedDB. Continue resumes the most recent save. Autosave runs when the player quits to the menu and when a mission completes. If saving fails on quitting, the game asks before anything is lost. When every slot is in use, New Game asks which save to replace.
- Interaction system: the nearest interactable shows a prompt, and its key or button starts the interaction.
- Dialogue box for the dialogue runtime: replies appear on screen, and a line with no replies continues with the interact key. Dialogue blocks movement while it is open.
- Phone: a camera that photographs evidence in view, and a journal that separates what was recorded from the player's interpretation. Photographs are saved as ids.
- The Tessera Exhibition, at the Meridian National Museum, with placeholder copy for the prologue.
- Chapter order (prologue, acts I to V, epilogue) as validated content.
- Title wordmark in the brand display face, with a restrained spatial-anomaly effect that is off under reduced motion. No title font is bundled: Michroma is only PROPOSED (D32).
- Touch buttons for interact, photograph, phone and pause.
- Key bindings for interact, phone, photograph and journal. The shell's settings can rebind them. Pause stays on Esc and the touch Pause button.
- Phase 2 to 5 foundations from `dev`, retained as modules: mission events and journal, evidence journal, photography capture and gallery, media repository, world-state save adapter, cloud and save comparison, and district streaming. They are tested but not wired into the session. The session uses only the dialogue runtime, mission progression and the narrative save adapter.
- Canon update from the owner's pack: GDD, Tessera science bible, architecture, technical specification, production roadmap and decision register (D17 to D23). Protagonist age 29.
- Touch controls on touch devices: a virtual stick, a Run hold, one-finger look and two-finger pinch zoom.
- Mobile browser profile (Pixel 7 emulation, landscape) in Playwright.
- Asset pipeline pilot: a script that generates five placeholder Eastbank GLB modules, a validated kit manifest and tests. The kit is not used by any scene yet. See `docs/ASSET_PIPELINE.md`.

### Changed

- The app version on screen comes from `package.json`. Development builds add "(dev)".
- The dev test scene has a placeholder character to talk to and a placeholder instrument to photograph.
- Menu and settings are no longer drawn by the game. The game's own screens are the phone, dialogue, the slot panel and the HUD.
- The development panel no longer takes pointer input, so touches reach the view.
- The viewport meta tag adds `viewport-fit=cover`. Layout uses safe-area insets and `100dvh`.

### Not yet built

- Media capture and photograph mission events. The phone records a photograph's id and its evidence only: it does not use `capturePhoto`, store an image or emit a mission event.
- Eastbank content and story scripts; real dialogue; the main menu backdrop (a placeholder until the first arc scene exists); audio; cloud saves; camera collision; gamepad; analogue stick; a physical-device test pass.

## 0.1.0 (unreleased)

### Added

- Project foundation: Vite, TypeScript (strict), React, Three.js, Rapier, Zustand, Zod, Vitest, Playwright, ESLint and Prettier.
- Engine: renderer lifecycle with resize and disposal, fixed-step game loop with interpolation, Rapier physics wrapper, keyboard, pointer and wheel input mapped to gameplay actions, asset cache with cancellation and disposal, and scene manager with supersession.
- Gameplay: kinematic character controller for the player, camera-relative movement, and a third-person orbit camera.
- Technical test scene: ground, obstacles, a low step and a wall, used to check movement, camera and collision. It is not the Eastbank slice.
- Narrative foundation: conditions, effects, dialogue graph validation, mission progression and a narrative store. All are pure logic, tested without rendering.
- Save foundation: versioned save schema (Zod), migration chain, IndexedDB store with atomic writes, one-step rolling backup and revision-based conflict refusal, save comparison, and a cloud adapter that honestly reports "not configured".
- Shared TBJ splash, shown first.
- Development HUD and the footer "Built by TheBooleanJulian".
- Julian Unified UI dark and light tokens.
- Browser tests: splash gating, HUD and footer, no console errors beyond the expected autoplay notice, W movement, camera drag, wall collision. Screenshot written to `docs/screenshots/dev-scene.png`.
- Favicon.

### Fixed

- Shadow map type changed from `PCFSoftShadowMap` (removed in this Three.js version) to `PCFShadowMap`.
