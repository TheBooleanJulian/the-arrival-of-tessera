# Changelog

Versions follow [Semantic Versioning](https://semver.org). Each release entry matches `version` in `package.json`; a test checks this.

## 0.3.0 (unreleased)

### Added

- Main menu, settings, credits, pause and the first-launch explanation come from the shared TBJ shell (v1.1.0, unmodified copy in `public/shell/`). The shell also asks for landscape on phones.
- New game asks for Joey's presentation (male or female) before play starts.
- Fullscreen and landscape lock when play starts, as in Straits Run. Leaving fullscreen pauses the game.
- Load game: three manual slots and an autosave, in this browser's IndexedDB. Continue resumes the most recent save.
- Save format version 2: mission progress and photographs, with a migration from version 1.
- Interaction system: the nearest interactable shows a prompt, and its key or button starts the interaction.
- Dialogue runner: data-driven conversations with conditions, evidence requirements and effects. Dialogue blocks movement while open.
- Phone: a camera that photographs evidence in view, and a journal that separates what was recorded from the player's interpretation.
- The Tessera Exhibition, at the Meridian National Museum. Its content is chosen by chapter, with placeholder copy for the prologue.
- Chapter order (prologue, acts I to V, epilogue) as validated content.
- Title wordmark in Michroma (SIL Open Font License), with a restrained spatial-anomaly effect. It is off when the system asks for reduced motion.
- Touch buttons for interact, photograph, phone and pause.
- Key bindings for interact, phone, photograph and journal. The shell's settings can rebind them; pause stays on Esc and the touch Pause button.

### Changed

- The app version on screen comes from `package.json`. Development builds add "(dev)".
- The dev test scene has a placeholder character to talk to and a placeholder instrument to photograph.
- Menu and settings are no longer drawn by the game. The game's own screens are the phone, dialogue, the slot panel and the HUD.

### Not yet built

- Eastbank content, story scripts and real dialogue; the main menu backdrop (a placeholder until the first arc scene exists); audio; cloud saves; camera collision; gamepad; analogue stick; a physical-device test pass.

## 0.2.0 (2027-01-02)

### Added

- Canon update from the owner's pack: GDD, Tessera science bible, architecture, technical specification, production roadmap and decision register (D17–D23). Protagonist age 29.
- Touch controls on touch devices: a virtual stick, a Run hold, one-finger look and two-finger pinch zoom.
- Mobile browser profile (Pixel 7 emulation) in Playwright.
- Pure tests for stick maths and touch state.
- Mobile screenshot in `docs/screenshots/mobile-scene.png`.

### Changed

- The development panel no longer takes pointer input, so touches reach the view.
- The viewport meta tag adds `viewport-fit=cover`. Layout uses safe-area insets and `100dvh`.

## 0.1.0 (2027-01-01)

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
