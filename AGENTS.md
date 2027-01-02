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
- `npm run test:e2e`: Playwright browser tests (needs `npx playwright install chromium` once, or set `CHROMIUM_PATH`).

Run `npm run verify` before each commit. Run the e2e suite when a change touches the scene, input,
camera, the shell, menus, the HUD or the save flow.

## Architecture rules

- Gameplay and narrative logic are plain TypeScript with no React or Three.js imports. Keep them
  under `src/narrative`, `src/gameplay`, `src/systems` and `src/data`. Narrative code must not depend
  on rendering.
- React renders 2D UI only. Never run per-frame work through React state. The engine publishes
  throttled snapshots through `src/app/debugStore.ts`. Session state (menus, phase, notices) lives in
  `src/app/sessionStore.ts`, updated by `src/app/sessionController.ts`.
- Simulation runs on the fixed step (`FIXED_STEP_SECONDS`). Rendering interpolates between steps.
- Content is data validated with Zod (`src/data/schemas`). Narrative text belongs in data files, not
  JSX. Use stable ids, never component references.
- Dependencies between modules must not be circular.
- Any new disposable (geometry, material, texture, body, controller, listener) needs a matching
  cleanup path. The scene's `unload` must also clean up a partly loaded scene.

## Save rules (SAVE_SYSTEM.md)

- Local IndexedDB is the default. The game must run without the network and without an account.
- Writes must carry a higher `revision` than the stored save. Stale writes are refused.
- Never overwrite a newer or different save silently. Use `compareSaveVersions`, or confirm with the player.
- Game saves stay in the game's own store (`src/systems/save`), not the shell's saves (D30).
- Cloud saves are not implemented. `notConfiguredCloudSave` reports that truthfully. Do not advertise
  cloud backup until a real adapter is implemented and verified end to end.
- New save fields require a schema version bump and a migration in `src/systems/save/migrations.ts`.
  Migrations must not silently drop data; refuse what cannot be migrated (D31).

## Shared TBJ shell and brand

- The shared TBJ shell (splash, main menu, settings, news, pause, intro, credits, landscape prompt) is
  copied unmodified from `thebooleanjulian-games/shell` into `public/shell/` (scripts and CSS) and
  `src/shell/` (types) with `node C:\dev\thebooleanjulian-games\shell\copy.mjs public\shell src\shell`.
  Never edit those copies. Change the shell in its own repo and copy it again. Game integration lives
  in `src/app/shellMenu.ts` (D28).
- Pause belongs to the shell (D29). Gameplay never binds Escape. The touch Pause button calls `shell.pause()`.
- Design tokens live in `src/ui/theme/tokens.css`, copied from `thebooleanjulian-brand/tokens/unified.json`.
  Components use the variables. Do not add hex values to UI code or invent brand colours.
- Brand fonts are Chakra Petch, IBM Plex Sans and JetBrains Mono, declared with system fallbacks.
  Michroma for the title wordmark is only PROPOSED (D32) and is not bundled: the wordmark uses the
  display face. Do not add any other typeface without approval.
- Every UI shows the footer "Built by TheBooleanJulian": `src/ui/hud/Footer.tsx` in play, and the
  shell's own footer in its menus.
- Phones play in landscape. Do not add a portrait phone layout (D34).

## Testing rules

- Unit and integration tests run in Node with Vitest, under `tests/unit` and `tests/integration`.
- Browser behaviour (WebGL, keyboard, pointer, touch, menus) is tested in `tests/e2e`: a desktop profile
  (`devScene.spec.ts`, `mechanics.spec.ts`, `shell.spec.ts`) and a Pixel 7 profile in landscape
  (`mobile.spec.ts`). Emulated touch is not a test on physical phones.
- Most gameplay tests open the game with `?test` (no splash, menu or intro). Menu tests go through the
  splash and menu, with the first-play intro flag set.
- Desktop and mobile are both first-class targets (D22). A change that touches input or UI needs both profiles to pass.
- Regression tests come with bug fixes. Agree expected outcomes before writing code for a feature.
  Do not edit a confirmed test to make it pass.
- Say what was not verified. Do not claim a feature works because its files exist.

## Git and delivery

- Flow: `feature/*` into `dev`, with PRs, never straight to `main`.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
- Update `docs/AI_USAGE_REGISTER.md` with any AI-assisted work accepted into the project.
- Update the README, CHANGELOG and docs when behaviour changes. Keep the README screenshots current
  (`docs/screenshots/`, demo data only).
- The app version comes from `package.json`. `CHANGELOG.md` must have a matching first heading (a test checks this).

## Do not

- Commit secrets, `.env` files or production data. Document variables in `.env.example` only.
- Add a dependency without justifying it against the standard library and existing packages.
- Add multiplayer, combat or procedural world generation. These are out of scope (GDD section 12).
