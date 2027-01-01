# Changelog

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

### Not yet built

- Dialogue, mission and evidence UI; phone and photography; interaction prompts; Eastbank content;
  save slots UI and first-launch explanation; cloud saves; audio; bundled brand fonts.
