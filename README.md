# THE ARRIVAL OF TESSERA

A browser-based, third-person, story-focused 3D adventure set in Meridian in 2042. Desktop and mobile browsers are both first-class targets. Built with TypeScript, Vite, React, Three.js and Rapier. The menus and pause screen come from the shared TBJ game shell.

## Screenshots

![Main menu: the title with the Tessera wordmark effect, the shared TBJ shell menu, over a placeholder backdrop](docs/screenshots/main-menu.png)

![Development test scene on desktop: third-person player on a ground plane with obstacles, a low step and a wall, with the runtime HUD](docs/screenshots/dev-scene.png)

![Development test scene on a phone in landscape: the virtual stick, the action buttons and Run](docs/screenshots/mobile-scene.png)

_The main menu backdrop is a placeholder. The technical test scene is a development build with demo geometry and placeholder content. It is not the Eastbank slice._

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

**Foundation stage, with the first play loop in a test scene.** The engine, player movement, camera, collision, touch controls, the shared menus, save slots and the save data layer are in place and tested. Placeholder dialogue and photography run in the test scene. The Eastbank slice is not built yet.

| Area                                                         | State                                                                         |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Renderer, loop, physics, input, scenes                       | Built and tested                                                              |
| Main menu, settings, news, pause, credits                    | Built: shared TBJ shell 1.1.0, unmodified copy                                |
| Desktop movement, orbit camera, collision                    | Built, in the test scene only                                                 |
| Touch: virtual stick, Run, look, pinch zoom, action buttons  | Built, tested in phone emulation only (landscape)                             |
| New Game, Continue, Load Game, three save slots and autosave | Built and tested in the browser, in this browser's IndexedDB                  |
| Narrative: conditions, effects, dialogue, missions           | Built as tested logic; the test scene's placeholder conversation runs in play |
| Phone: camera and journal, photography of evidence           | Placeholder: one instrument to photograph, with placeholder rules             |
| Cloud saves (Supabase, Google sign-in)                       | **Not built.** The game reports cloud saves as not configured.                |
| Eastbank slice, story, real evidence and exhibition content  | Not started                                                                   |
| Audio, CI, bundled brand fonts                               | Not started. Michroma for the title is only proposed (D32) and is not bundled |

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

The shared TBJ splash plays first, then the main menu. A key, tap or click skips the splash. Opening the game with `?test` starts a new game straight away, with no splash, menu or intro, which is useful for testing.

## Controls

- **Desktop:** W A S D move, Shift runs, arrow keys or mouse drag look, the wheel zooms, E talks or continues, F photographs, Q opens the camera, J opens the journal, Esc pauses.
- **Touch (phones play in landscape):** the left stick moves, Run sprints, one finger on the view looks, two fingers pinch to zoom. Use talks, Photo takes a photograph, Phone opens the camera and Pause opens the pause menu.
- Keys other than Esc can be changed in the shell's Settings under Controls. Pause always stays on Esc.

## Scripts

| Command                | Does                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| `npm run dev`          | Development server                                                                                 |
| `npm run build`        | Typecheck and production build to `dist/`                                                          |
| `npm run typecheck`    | TypeScript, strict mode, for app and config files                                                  |
| `npm run lint`         | ESLint, with type-aware rules for `src` and `tests`                                                |
| `npm run format:check` | Prettier check                                                                                     |
| `npm test`             | Unit and integration tests (Vitest)                                                                |
| `npm run test:e2e`     | Browser tests (Playwright, Chromium with software WebGL): desktop profile and Pixel 7 in landscape |
| `npm run verify`       | Typecheck, lint, format check, unit and integration tests and build (not the browser tests)        |

## Project layout

```
src/
  app/          composition root (Game), shared shell integration, session controller and stores, fullscreen
  engine/       renderer, fixed-step loop, physics, input, assets, scenes
  gameplay/     player controller and movement, orbit camera, interaction, photography, mechanics
  narrative/    conditions, effects, dialogue runner and registry, missions, exhibition choice, state
  world/        district state rules and the technical test scene
  systems/save/ save schema (v2), migrations, IndexedDB store, slots, cloud boundary
  data/         Zod schemas, validated content (placeholder where marked) and configuration
  ui/           React screens (title, presentation, save slots), dialogue, phone, HUD, touch controls, theme
  shared/       math, typed event bus, shared types
  shell/        types for the shared TBJ shell (copied, not edited)
tests/
  unit/         pure logic (Vitest, Node)
  integration/  Rapier physics, IndexedDB saves, scene lifecycle
  e2e/          browser behaviour: shell and menus, mechanics, desktop and landscape touch profiles (Playwright)
docs/           design canon, architecture, decisions, production plan, screenshots
public/         static assets: the shared TBJ shell (public/shell, unmodified), news.json
```

Design canon lives in `docs/`. Start with `docs/GDD.md`, `docs/ARCHITECTURE.md` and `docs/TECHNICAL_SPEC.md`. 3D asset conventions and the placeholder Eastbank kit are in `docs/ASSET_PIPELINE.md`. Project rules for agents are in `AGENTS.md`.

## Save data

Saves are local by default. Progress is kept in this browser's IndexedDB: three manual slots and an autosave. New Game fills the first empty manual slot and asks which save to replace when every slot is in use. Autosave runs when you quit to the menu, and the game asks before quitting if that save fails. Continue resumes the most recent save. Progress is lost if browser data is cleared, or if you use another browser or device. Cloud backup is not available yet. The game never saves to the cloud without an explicit sign-in, and that path is not built.

## Known limits

- Touch controls are tested with Pixel 7 emulation in Chromium, in landscape only. Physical phones and tablets, iOS Safari, and notched screens are not verified.
- On a phone in landscape, the development panel sits under the virtual stick. Hide it in Settings under Development panel.
- The stick is digital: a direction is either held or not, with no analogue speed.
- Photography uses placeholder rules: a 10 m range, a 30° half-angle and no occlusion. Photographs are records, not image files.
- The conversation and the instrument are placeholder content, not canon.
- No fonts are bundled. Brand fonts are still system fallbacks, and the title uses the display face (D32).
- The main menu backdrop is a placeholder. The shell's settings offer no sound or graphics options yet, because the game has no audio.
- Automated tests run WebGL in software, at about 13 fps. Frame rates from those runs are not performance data.
- The test scene has no camera collision, so the camera can pass through walls.
- Movement values, colours and district starting values are placeholders (see `docs/DECISIONS_AND_OPEN_QUESTIONS.md`).
- The production bundle is about 5.3 MB minified, mostly the Rapier compat build (its WASM is embedded as base64).
- Browser tests run on Chromium only.
