# AGENTS.md: The Arrival of Tessera

Instructions for AI agents working in this repository. Global rules come from
`thebooleanjulian-branding/AGENTS.md`. This file adds project rules and takes precedence for this repo.

## Read first

1. `docs/GDD.md`, `docs/ARCHITECTURE.md`, `docs/TECHNICAL_SPEC.md`, `docs/PRODUCTION_ROADMAP.md`.
2. The canon bibles: `NARRATIVE_BIBLE.md`, `WORLD_BIBLE.md`, `CHARACTER_BIBLE.md`, and `TESSERA_SCIENCE_BIBLE.md` for any Tessera content.
3. `docs/DECISIONS_AND_OPEN_QUESTIONS.md`. Do not resolve open questions in code or narrative.

Status labels in the docs: **CANON** (decided), **PROPOSED** (awaiting confirmation), **TBD** (do not invent).
Content you add must carry the right label. Placeholder content uses `status: 'placeholder'`.

## Commands

- `npm run dev`: development server on port 5173.
- `npm run verify`: typecheck, lint, format check, unit and integration tests, and production build.
- `npm run test:e2e`: Playwright browser tests (needs `npx playwright install chromium` once).

Run `npm run verify` before each commit. Run the e2e suite when a change touches the scene, input,
camera, splash or HUD.

## Architecture rules

- Gameplay and narrative logic are plain TypeScript with no React or Three.js imports. Keep them
  under `src/narrative`, `src/gameplay`, `src/systems` and `src/data`. Narrative code must not depend
  on rendering.
- React renders 2D UI only. Never run per-frame work through React state. The engine publishes
  throttled snapshots through `src/app/debugStore.ts`.
- Simulation runs on the fixed step (`FIXED_STEP_SECONDS`). Rendering interpolates between steps.
- Content is data validated with Zod (`src/data/schemas`). Narrative text belongs in data files, not
  JSX. Use stable ids, never component references.
- Dependencies between modules must not be circular.
- Any new disposable (geometry, material, texture, body, controller, listener) needs a matching
  cleanup path. The scene's `unload` must also clean up a partly loaded scene.

## Save rules (SAVE_SYSTEM.md)

- Local IndexedDB is the default. The game must run without the network and without an account.
- Writes must carry a higher `revision` than the stored save. Stale writes are refused.
- Never overwrite a newer or different save silently. Use `compareSaveVersions`.
- Cloud saves are not implemented. `notConfiguredCloudSave` reports that truthfully. Do not advertise
  cloud backup until a real adapter is implemented and verified end to end.
- New save fields require a schema version bump and a migration in `src/systems/save/migrations.ts`.

## Brand and shared components

- Design tokens live in `src/ui/theme/tokens.css`, copied from `thebooleanjulian-brand/tokens/unified.json`.
  Components use the variables. Do not add hex values to UI code or invent brand colours.
- Fonts are declared with system fallbacks. Do not add typefaces without approval.
- The splash is `public/tbj-splash.js`, copied from `thebooleanjulian-games/splash/dist/`. Never edit
  it. Replace it with a newer build from that repo. It is loaded in `index.html` before the module.
- Every UI shows the footer "Built by TheBooleanJulian" (`src/ui/hud/Footer.tsx`).

## Testing rules

- Unit and integration tests run in Node with Vitest, under `tests/unit` and `tests/integration`.
- Browser behaviour (WebGL, keyboard, pointer, touch, splash) is tested in `tests/e2e`, with a desktop profile (`devScene.spec.ts`) and a Pixel 7 touch profile (`mobile.spec.ts`). Emulated touch is not a test on physical phones.
- Desktop and mobile are both first-class targets (D22). A change that touches input or UI needs both profiles to pass.
- Regression tests come with bug fixes. Agree expected outcomes before writing code for a feature.
  Do not edit a confirmed test to make it pass.
- Say what was not verified. Do not claim a feature works because its files exist.

## Git and delivery

- Flow: `feature/*` into `dev`, with PRs, never straight to `main`.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
- Update `docs/AI_USAGE_REGISTER.md` with any AI-assisted work accepted into the project.
- Update the README, CHANGELOG and docs when behaviour changes. Keep the README screenshot current
  (`docs/screenshots/`, demo data only).

## Do not

- Commit secrets, `.env` files or production data. Document variables in `.env.example` only.
- Add a dependency without justifying it against the standard library and existing packages.
- Add multiplayer, combat or procedural world generation. These are out of scope (GDD section 12).
