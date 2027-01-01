# THE ARRIVAL OF TESSERA

A browser-based, third-person, story-focused 3D adventure set in Meridian in 2042. Desktop and mobile browsers are both first-class targets. Built with TypeScript, Vite, React, Three.js and Rapier.

## Screenshots

![Development test scene on desktop: third-person player on a ground plane with obstacles, a low step and a wall, with the runtime HUD](docs/screenshots/dev-scene.png)

![Development test scene on a phone: the same scene with the virtual stick and Run button](docs/screenshots/mobile-scene.png)

_The technical test scene (development build, demo geometry). It is not the Eastbank slice._

## Start here

1. Read `docs/GDD.md` for the overall game direction and player experience.
2. Read `docs/TESSERA_SCIENCE_BIBLE.md` for the fictional scientific premise, capability boundaries and discovery progression.
3. Read `docs/ARCHITECTURE.md` and `docs/TECHNICAL_SPEC.md` before implementing systems.
4. Use `docs/PRODUCTION_ROADMAP.md` to sequence development. Prove the Eastbank vertical slice before expanding the world.
5. Treat `docs/DECISIONS_AND_OPEN_QUESTIONS.md` as the authoritative decision register. Do not silently resolve owner-level open questions.

## Canon decisions

- **Title:** The Arrival of Tessera.
- **Setting:** Meridian, a fictional coastal metropolis, 2042.
- **Protagonist:** Joey Tan, age 29. The player selects male or female presentation; the shared name and core biography remain the same.
- **Tessera:** A newly discovered additional spatial dimension.
- **Primary capability:** Spatial engineering.
- **Secondary capability:** Tessera-enabled materials science.
- **Future-only capability:** Spatial traversal is not achievable during the main game's timeframe.
- **Save model:** Guest-first hybrid. Local browser saves work by default; optional cloud saves are available through Google login.
- **Equipment:** Phone camera always available; mirrorless camera used for photography gigs. Free-exploration carry rules remain open.
- **Motifs:** Joey's bonsai; environmental copper ingot and ruler; photography; evolving historical exhibition; subtle AI-generated representation motif.
- **AI in 2042:** Mature and commonplace. It does not undergo a parallel adoption arc and is not the game's central technological conflict.
- **Repository:** Public. Never commit secrets, credentials, private configuration or assets without suitable redistribution rights.
- **Visual identity:** Hybrid. Shared TBJ interface/design tokens may be reused selectively; the game retains its own in-world UI and art direction.
- **Platforms:** Desktop and mobile are first-class targets from the beginning. Exact browser/device matrix and performance thresholds remain open.

## Status conventions

- **CANON / CONFIRMED:** Explicitly approved project direction.
- **PROPOSED:** A recommendation awaiting owner approval.
- **TBD / OPEN:** Intentionally unresolved. Do not invent an answer in code or narrative.
- **IMPLEMENTATION DECISION:** An engineering choice already made for the current foundation; revisit only with a documented reason.

## Initial implementation objective

Build a 20–30 minute Eastbank vertical slice that demonstrates movement, interaction, dialogue, phone photography, investigation, a first Tessera anomaly, one consequential choice and reliable local save/load. The slice must be usable on desktop and mobile, even if visual fidelity and performance targets differ by device class. Cloud-save integration may follow once local saves are reliable, but the data model and interface must accommodate it from the beginning.

## Status of the code

**Prototype stage — `0.2.0-alpha.1`.** The Eastbank greybox proof-of-concept is integrated on the development workstream. It includes primitive traversal, resident interaction, the Proof of Change mission loop, phone capture and local narrative persistence. Automated verification is being repaired; desktop/mobile end-to-end playthrough and physical-device checks remain outstanding. Do not treat this prerelease as a completed vertical slice.

| Area                                                             | State                                                          |
| ---------------------------------------------------------------- | -------------------------------------------------------------- |
| Renderer, loop, physics, input, scenes                           | Built and tested                                               |
| Desktop movement, orbit camera, collision                        | Built, in the test scene only                                  |
| Touch: virtual stick, Run, one-finger look, pinch zoom           | Built, tested in phone emulation only                          |
| Narrative: conditions, effects, dialogue validation, missions    | Built as tested logic; not connected to play                   |
| Save data: schema, migrations, IndexedDB store, conflict refusal | Built and tested; not yet wired to play or a save UI           |
| Cloud saves (Supabase, Google sign-in)                           | **Not built.** The game reports cloud saves as not configured. |
| Eastbank slice, dialogue, phone, photography, evidence           | Not started                                                    |
| Audio, bundled brand fonts, CI                                   | Not started                                                    |

See the versioning and release gates in `docs/PRODUCTION_ROADMAP.md` for milestone numbering and `docs/PRODUCTION_ROADMAP.md` for the plan.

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

The shared TBJ splash plays first. Any key, tap or click skips it.

## Controls

- **Desktop:** W A S D move, Shift runs, arrow keys or mouse drag look, the wheel zooms.
- **Touch:** the left stick moves, Run sprints, one finger on the view looks, two fingers pinch to zoom.

## Scripts

| Command                | Does                                                                                         |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| `npm run dev`          | Development server                                                                           |
| `npm run build`        | Typecheck and production build to `dist/`                                                    |
| `npm run typecheck`    | TypeScript, strict mode, for app and config files                                            |
| `npm run lint`         | ESLint, with type-aware rules for `src` and `tests`                                          |
| `npm run format:check` | Prettier check                                                                               |
| `npm test`             | Unit and integration tests (Vitest)                                                          |
| `npm run test:e2e`     | Browser tests (Playwright, Chromium with software WebGL): desktop and Pixel 7 touch profiles |
| `npm run verify`       | Typecheck, lint, format check, unit tests and build                                          |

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
  ui/           React HUD, touch controls and theme tokens
  shared/       math, typed event bus, shared types
tests/
  unit/         pure logic (Vitest, Node)
  integration/  Rapier physics, IndexedDB saves, scene lifecycle
  e2e/          browser behaviour: desktop and touch profiles (Playwright)
docs/           design canon, architecture, decisions, production plan
public/         static assets and the shared TBJ splash (tbj-splash.js)
```

Design canon lives in `docs/`. Start with `docs/GDD.md`, `docs/ARCHITECTURE.md` and `docs/TECHNICAL_SPEC.md`. Project rules for agents are in `AGENTS.md`.

## Save data

Saves are local by default. Progress is kept in this browser's IndexedDB and is lost if browser data is cleared, or if you use another browser or device. Cloud backup is not available yet. The game never saves to the cloud without an explicit sign-in, and that path is not built.

## Known limits

- Touch controls are tested with Pixel 7 emulation in Chromium. Physical phones and tablets, iOS Safari, and notched screens are not verified.
- The stick is digital: a direction is either held or not, with no analogue speed.
- The development panel covers much of a phone screen. It does not block touch, but it hides the view. It is removed from player builds.
- Automated tests run WebGL in software, at about 13 fps. Frame rates from those runs are not performance data.
- The test scene has no camera collision, so the camera can pass through walls.
- Movement values, colours and district starting values are placeholders (see `docs/DECISIONS_AND_OPEN_QUESTIONS.md`).
- The production bundle is about 5.2 MB minified, mostly the Rapier compat build (its WASM is embedded as base64).
- Brand fonts are declared but not bundled, so the UI uses system fallbacks.
- Browser tests run on Chromium only.
