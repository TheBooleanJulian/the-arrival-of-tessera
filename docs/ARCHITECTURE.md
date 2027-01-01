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
