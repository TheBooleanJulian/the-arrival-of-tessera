# THE ARRIVAL OF TESSERA

A browser-based, third-person narrative adventure set in Meridian, 2042. Built with TypeScript, Vite, React, Three.js and Rapier.

## Screenshots

![Development test scene: third-person player on a ground plane with obstacles, a low step and a wall, with the runtime HUD](docs/screenshots/dev-scene.png)

_The technical test scene (development build, demo geometry). It is not the Eastbank slice._

## Status

**Foundation stage.** The engine, player movement, camera, collision, narrative logic and the save
data layer are in place and tested. The playable vertical slice is not built yet.

| Area                                                             | State                                                          |
| ---------------------------------------------------------------- | -------------------------------------------------------------- |
| Renderer, loop, physics, input, scenes                           | Built and tested                                               |
| Third-person movement, orbit camera, collision                   | Built, in the test scene only                                  |
| Narrative: conditions, effects, dialogue validation, missions    | Built as tested logic; not connected to play                   |
| Save data: schema, migrations, IndexedDB store, conflict refusal | Built and tested; not yet wired to play or a save UI           |
| Cloud saves (Supabase, Google sign-in)                           | **Not built.** The game reports cloud saves as not configured. |
| Eastbank slice, dialogue, phone, photography, evidence           | Not started                                                    |
| Audio, bundled brand fonts, CI                                   | Not started                                                    |

See `CHANGELOG.md` for what changed and `docs/PRODUCTION_ROADMAP.md` for the plan.

## Getting started

Requirements: Node 22.12 or later (tested on Node 24).

```sh
npm install
npx playwright install chromium   # once, for the browser tests
npm run dev                        # http://localhost:5173
```

If Playwright cannot download its Chromium build (for example behind a firewall), point the browser tests at any local Chromium or Chrome:

```sh
CHROMIUM_PATH="C:\path\to\chrome.exe" npm run test:e2e
```

The shared TBJ splash plays first. Any key or click skips it. Controls in the test scene:
W A S D move, Shift runs, arrow keys or mouse drag look, and the wheel zooms.

## Scripts

| Command                | Does                                                     |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Development server                                       |
| `npm run build`        | Typecheck and production build to `dist/`                |
| `npm run typecheck`    | TypeScript, strict mode, for app and config files        |
| `npm run lint`         | ESLint, with type-aware rules for `src` and `tests`      |
| `npm run format:check` | Prettier check                                           |
| `npm test`             | Unit and integration tests (Vitest)                      |
| `npm run test:e2e`     | Browser tests (Playwright, Chromium with software WebGL) |
| `npm run verify`       | Typecheck, lint, format check, unit tests and build      |

## Project layout

```
src/
  app/          composition root (Game), React shell, runtime stats store
  engine/       renderer, fixed-step loop, physics, input, assets, scenes
  gameplay/     player controller and movement, orbit camera
  narrative/    conditions, effects, dialogue validation, missions, state
  world/        district state rules and the technical test scene
  systems/save/ save schema, migrations, IndexedDB store, cloud boundary
  data/         Zod schemas, validated content and configuration
  ui/           React HUD and theme tokens
  shared/       math, typed event bus, shared types
tests/
  unit/         pure logic (Vitest, Node)
  integration/  Rapier physics, IndexedDB saves, scene lifecycle
  e2e/          browser behaviour (Playwright)
docs/           design canon, architecture, decisions, production plan
public/         static assets and the shared TBJ splash (tbj-splash.js)
```

Design canon lives in `docs/`. Start with `docs/GDD.md`, `docs/ARCHITECTURE.md` and `docs/TECHNICAL_SPEC.md`.
Project rules for agents are in `AGENTS.md`.

## Canon decisions

- Title: **The Arrival of Tessera**
- Setting: Meridian, 2042
- New dimension: **Tessera**
- Protagonist: **Joey Tan**, player-selectable male or female presentation; shared name and core biography
- Save model: guest-first hybrid; local browser saves by default, optional cloud saves through Google login
- Equipment: phone camera always available; mirrorless camera used for photography gigs
- Core motifs: Joey's bonsai; environmental copper ingot and ruler; photography; evolving historical exhibition; subtle AI-generated representation motif

## Status conventions

- **CANON**: explicitly decided or established in the project brief.
- **PROPOSED**: recommended design awaiting confirmation.
- **TBD**: intentionally unresolved; do not invent an answer in implementation.

## Save data

Saves are local by default. Progress is kept in this browser's IndexedDB and is lost if browser data is cleared, or if you use another browser or device. Cloud backup is not available yet. The game never saves to the cloud without an explicit sign-in, and that path is not built.

## Known limits

- The test scene has no camera collision, so the camera can pass through walls.
- Movement values, colours and district starting values are placeholders (see `docs/DECISIONS_AND_OPEN_QUESTIONS.md`).
- The production bundle is about 5.2 MB minified, mostly the Rapier compat build (its WASM is embedded as base64).
- Brand fonts are declared but not bundled, so the UI uses system fallbacks.
- Browser tests run on Chromium only, with software WebGL. Other browsers and GPUs are not verified.
