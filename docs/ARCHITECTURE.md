# Architecture Decision Record — Browser Game Framework

**Decision status:** Recommended baseline for implementation  
**Project:** The Arrival of Tessera

## Context
The game is a third-person, story-driven 3D experience targeting modern browsers. Maintainability, modular content and reliable save behaviour are higher priorities than building a general-purpose engine. The architecture should support desktop first while remaining adaptable to other device targets.

## Decision
Use a TypeScript browser stack:
- **Three.js** for 3D rendering, scene graph, cameras, materials, animation integration and asset loading.
- **React** for menus, HUD, dialogue, journal, map, settings and other 2D interfaces.
- **Vite** for development and bundling.
- **Rapier** for physics and collision where needed.
- **Zustand** for UI/application state and carefully scoped gameplay state stores.
- **Zod** for runtime validation of data-driven content and save payloads.
- **Vitest** for unit and integration tests.
- **Playwright** for browser end-to-end tests.
- **IndexedDB** for default local guest saves.
- **Supabase** for optional cloud persistence and authentication, with Google login as the initial cloud sign-in route.

## Architectural principles
1. Keep narrative and gameplay rules independent of rendering.
2. Use event-driven communication between gameplay systems.
3. Keep authored content data-driven and schema-validated.
4. Treat local saves as first-class, not a temporary fallback.
5. Cloud sync must never silently overwrite a newer local or cloud save.
6. Stream or load districts independently; do not require the entire city to remain resident.
7. Prefer small, testable systems over a monolithic game manager.

## Proposed repository structure

```text
project/
├── public/assets/
│   ├── audio/
│   ├── fonts/
│   ├── images/
│   ├── models/
│   └── textures/
├── docs/
├── src/
│   ├── app/                 # app bootstrap and routing/state composition
│   ├── engine/
│   │   ├── renderer/        # Three.js renderer and render loop
│   │   ├── scene/           # scene lifecycle and district loading
│   │   ├── physics/         # Rapier integration
│   │   ├── audio/           # audio manager
│   │   ├── animation/       # AnimationMixer adapters
│   │   ├── input/           # keyboard, mouse, gamepad abstraction
│   │   └── assets/          # loading, caching and disposal
│   ├── gameplay/
│   │   ├── player/
│   │   ├── camera/
│   │   ├── interaction/
│   │   ├── photography/
│   │   ├── investigation/
│   │   └── transportation/
│   ├── narrative/
│   │   ├── dialogue/
│   │   ├── missions/
│   │   ├── characters/
│   │   ├── choices/
│   │   ├── relationships/
│   │   ├── conditions/
│   │   └── endings/
│   ├── world/
│   │   ├── districts/
│   │   ├── locations/
│   │   ├── npcs/
│   │   ├── environment/
│   │   └── events/
│   ├── systems/
│   │   ├── save/
│   │   ├── settings/
│   │   ├── progression/
│   │   └── accessibility/
│   ├── ui/
│   │   ├── hud/
│   │   ├── dialogue/
│   │   ├── journal/
│   │   ├── camera/
│   │   ├── map/
│   │   └── menus/
│   ├── data/                # validated authored content
│   └── shared/              # types, events, utilities
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Runtime boundaries
- Three.js owns the 3D scene and render lifecycle.
- React owns DOM-based UI. Avoid rendering every frame through React.
- Gameplay systems expose state/events to UI adapters; UI must not directly mutate scene internals.
- Physics uses fixed or semi-fixed stepping independent of render frame rate.
- Narrative content uses IDs and schemas rather than hard-coded component references.
- Asset loading must support cancellation, caching and disposal when districts unload.

## Shared browser-game framework
If a second browser game (such as SHIN SEKAI or STRAITS RUN) later shares infrastructure, extract only proven reusable modules: input abstraction, rendering lifecycle, asset pipeline, physics adapter, save interfaces and UI primitives. Do not prematurely create a universal framework or force different game designs into one architecture.

## Risks and mitigations
- **Browser performance:** profile early, use LOD, texture budgets, instancing and district streaming.
- **Memory leaks:** explicit disposal for geometries, materials, textures and event subscriptions.
- **Save conflicts:** versioned snapshots, timestamps, checksums and explicit conflict UI.
- **Over-engineering:** implement only systems required by the vertical slice; expand behind stable interfaces.
- **Third-party service dependence:** local play and local saves must work without Supabase availability.

## Alternatives considered
- **Godot Web export:** capable engine, but this project prioritises browser-native integration and a maintainable web stack.
- **Raw WebGL:** too much engine work for the project scope.
- **React-driven 3D scene:** avoid coupling render updates to React reconciliation; use Three.js directly.

## Implementation status (foundation, 2027-01-01)

Implemented and verified: the engine loop and renderer lifecycle, physics wrapper, input actions,
asset cache, scene manager, player controller, orbit camera, the technical test scene, narrative
conditions, effects, dialogue-graph validation, mission progression, the save schema, migrations, the
IndexedDB store and the cloud boundary (not configured). See `CHANGELOG.md` and `README.md` for the
current list and for what is not built.

### Layout: where the code departs from the proposed tree
- `src/ui/theme/` is added for the design tokens (brand `tokens/unified.json`). The proposed tree has no theme folder.
- `src/narrative/flags/`, `src/narrative/state/` and `src/narrative/missions/` hold the flag effects, the combined advance step and mission progression. Their names are more specific than the proposed `choices/` and `relationships/`.
- `src/world/environment/DevTestScene.ts` is a technical test scene, not a district. Districts are not built yet.
- `src/data/schemas/` holds the Zod schemas, and `src/data/content/` and `src/data/config/` hold validated content and configuration. Save schemas live with the save system in `src/systems/save/`.
- `src/app/` holds the composition root (`Game.ts`), the React shell and the runtime-stats store. Gameplay and narrative code never import from `src/app/`.
- Empty documented folders carry a `.gitkeep` until their first file exists.

### Dependency direction
`shared` and `data` are leaves. `narrative` depends on `data` and `shared`, never on rendering. `engine`
depends on `shared` and defines the `SceneModule` contract. `gameplay` and `world` depend on `engine`.
`app` wires everything. `ui` depends on `app`'s stats store only. Checked by inspection, not by tooling:
the build does not detect import cycles, so an automated cycle check is an open item.

### Fixed step and interpolation
Simulation runs at 60 Hz (`FIXED_STEP_SECONDS`), with at most five steps per frame and frames clamped to
0.25 s. Physics steps once per simulation step. Rendering uses the leftover time as `alpha` to blend the
last two positions.

### Save architecture in code
- Writes go through one IndexedDB transaction that checks the stored revision, writes the previous
  version to a backup store, then writes the new version.
- Loads run the migration chain and validate the result. Corrupt or newer data throws, and nothing is
  silently discarded.
- The cloud adapter is an interface. Its only implementation reports "not configured" and rejects every
  call. The Supabase adapter is not built yet.
