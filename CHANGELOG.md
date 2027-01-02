# Changelog

## [0.3.0-alpha.1] — 2027-01-02

### Added

- Save schema v3 with persisted research progression IDs.
- v2-to-v3 save migration that preserves existing state and initialises empty research progression.
- Research save adapter and round-trip tests.
- Photo-capture metadata save adapter and round-trip tests; image blobs remain in the separate IndexedDB media store.
- Phase 3A asset pipeline contract, including Eastbank kit scope, metadata, collision, LOD and performance acceptance gates.
- Explicit remaining-work sequence for Phases 1–7.

### Validation

- GitHub Actions verification is pending for this branch. This prerelease is not a verified Phase 2 release.

## 0.1.0 (unreleased)

### Added

- Project foundation: Vite, TypeScript (strict), React, Three.js, Rapier, Zustand, Zod, Vitest,
  Playwright, ESLint and Prettier.
- Engine: renderer lifecycle with resize and disposal, fixed-step game loop with interpolation,
  Rapier physics wrapper, keyboard, pointer and wheel input mapped to gameplay actions, asset cache with
  cancellation and disposal, and scene manager with supersession.
- Gameplay: kinematic character controller for the player, camera-relative movement, and a third-person
  orbit camera.
- Technical test scene: ground, obstacles, a low step and a wall, used to check movement, camera and
  collision. It is not the Eastbank slice.
- Narrative foundation: conditions, effects, dialogue graph validation, mission progression and a
  narrative store. All are pure logic, tested without rendering.
- Save foundation: versioned save schema (Zod), migration chain, IndexedDB store with atomic writes,
  one-step rolling backup and revision-based conflict refusal, save comparison, and a cloud adapter
  that honestly reports "not configured".
- Shared TBJ splash (copied from `thebooleanjulian-games/splash/dist`, version 1.1.0), shown first.
- Development HUD and the footer "Built by TheBooleanJulian".
- Julian Unified UI dark and light tokens.
- Browser tests (Playwright, Chromium with software WebGL): splash gating, HUD and footer, no console
  errors beyond the expected autoplay notice, W movement, camera drag, and wall collision. Screenshot
  written to `docs/screenshots/dev-scene.png`.
- Favicon.

### Fixed

- Shadow map type changed from `PCFSoftShadowMap` (removed in this Three.js version) to `PCFShadowMap`.

### Changed (2027-01-02)

- Canon documents updated from the owner's pack: GDD, architecture, technical specification, production
  roadmap and decision register (D17 to D23). Owner items C1 to C3 are resolved. The Tessera science bible
  is added.
- Protagonist age is 29 (D20), in the character bible and the GDD.
- Desktop and mobile are first-class targets (D22). Touch input is now part of the foundation.
- The development panel no longer takes pointer input, so touches reach the view (D26).
- The viewport meta tag adds `viewport-fit=cover`; layout uses safe-area insets and `100dvh`.

### Added (2027-01-02)

- Touch controls for phones and tablets: a virtual stick for movement, a Run hold, one-finger look and
  two-finger pinch zoom (D24, D25). They appear only on touch devices.
- Mobile browser profile (Pixel 7 emulation) in Playwright, with touch boot, stick, Run, look and pinch tests
  (D27). Desktop browser tests now run only on the desktop profile.
- Pure tests for the stick maths and touch state in the input manager.
- Mobile screenshot in `docs/screenshots/mobile-scene.png`.

### Not yet built

- Dialogue, mission and evidence UI; phone and photography; interaction prompts; Eastbank content;
  save slots UI and first-launch explanation; cloud saves; audio; bundled brand fonts.
