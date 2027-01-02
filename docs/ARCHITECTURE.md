# Architecture Decision Record — The Arrival of Tessera

**Status:** Development baseline  
**Approved direction:** Browser-native 3D game; desktop and mobile first-class targets  

## 1. Decision summary

Use a browser-native TypeScript application with Three.js for 3D rendering and React for DOM-based interfaces. Vite provides the development server and build pipeline. Rapier provides character collision and selected physical interactions. Zustand manages UI-facing state snapshots; Zod validates authored and persisted data.

The architecture must support desktop and mobile from the beginning. It should adapt controls and UI to device capabilities rather than treat mobile as a later port.

## 2. Technology stack

- TypeScript
- Vite
- React
- Three.js
- `@dimforge/rapier3d-compat`
- Zustand
- Zod
- Vitest
- Playwright
- IndexedDB for local saves
- Supabase and Google OAuth for optional cloud saves, subject to service configuration

Use the versions recorded in the lockfile and decision register. Do not upgrade major dependencies without checking compatibility and updating tests.

## 3. Architectural principles

1. Rendering, gameplay, narrative, persistence and UI are separate responsibilities.
2. React owns DOM UI; Three.js owns the 3D scene and render lifecycle.
3. Narrative content is data-driven and validated, not embedded in scene components.
4. Gameplay systems communicate through explicit interfaces and events.
5. Input maps physical devices to semantic actions.
6. Local guest play must not depend on authentication or network availability.
7. Desktop and mobile share gameplay and narrative state, while input and UI presentation may differ.
8. Build only what the current milestone requires; avoid speculative framework abstractions.

## 4. Repository structure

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
│   ├── app/
│   ├── engine/
│   │   ├── renderer/
│   │   ├── scene/
│   │   ├── physics/
│   │   ├── audio/
│   │   ├── animation/
│   │   ├── input/
│   │   └── assets/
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
│   ├── data/
│   └── shared/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── package.json
├── tsconfig.json
└── vite.config.ts
```

Directories may remain placeholders until a milestone requires them. Do not interpret a directory or interface stub as a completed system.

## 5. Runtime boundaries

- Three.js owns scene objects, rendering, camera transforms and render lifecycle.
- React owns DOM-based UI, menus, dialogue, phone screens, settings and accessibility controls.
- Gameplay systems expose state/events to UI adapters. UI must not directly mutate scene internals.
- Physics uses a fixed or semi-fixed timestep independent of render frame rate.
- Narrative content uses stable IDs and schemas rather than hard-coded component references.
- Asset loading supports cancellation, caching and explicit disposal when districts unload.
- Device-specific input adapters translate keyboard, mouse, touch and (if approved) gamepad input into semantic gameplay actions.

## 6. Input architecture

Use action-based input. Gameplay code consumes actions such as `move`, `look`, `interact`, `run`, `openPhone`, `capturePhoto` and `openJournal`, not physical key codes. Pause is not a gameplay action: the shell owns it (D29).

Provide adapters for:
- Keyboard and mouse.
- Touch controls, including virtual movement and camera-look regions.
- Gamepad only if/when included in the approved product scope.

Input presentation must account for pointer-lock availability, browser gesture restrictions, screen orientation and touch-safe UI areas. Avoid hover-only interactions. Rebinding and control customisation should be possible without changing gameplay systems.

## 7. Responsive UI architecture

Use shared semantic components and design tokens where appropriate, with separate responsive layouts for desktop and mobile. The approved hybrid identity permits selected TBJ tokens in common interface foundations; the in-world visual language remains game-specific.

- Keep essential dialogue, objectives and interaction prompts readable at mobile sizes.
- Respect device safe areas and virtual keyboard behaviour.
- Do not place critical controls beneath browser chrome or system gestures.
- Avoid scaling a dense desktop HUD down unchanged.
- Test touch target size, text wrapping, modal behaviour and camera-control conflicts on actual devices.

## 8. World and streaming

Treat each district and major interior as a modular authored space. Load only the current district and necessary adjacent content. Use explicit loading/unloading boundaries and dispose of GPU resources when spaces unload.

Do not build a full city simulation. Use authored NPC routines and local events only where they support the narrative.

## 9. Narrative and event architecture

Use data-driven definitions for dialogue, missions, evidence, relationship conditions and district-state effects. Events should communicate meaningful changes such as evidence discovered, dialogue completed, relationship changed, mission advanced and district state updated.

Avoid coupling story logic to rendering objects. A narrative event should be testable without loading a 3D scene.

## 10. Save architecture

Local IndexedDB is the default. Optional cloud saves use a provider adapter, with Google login as the initially intended identity provider. The game must work as a guest without network access.

Local and cloud saves require versioned schemas, safe migration, conflict handling and explicit player-facing sync status. Login must never silently replace an existing local save.

## 11. Shared browser-game framework

If another browser game later shares infrastructure, extract only proven reusable modules: input abstraction, rendering lifecycle, asset pipeline, physics adapter, save interfaces and UI primitives. Do not prematurely create a universal framework or force different game designs into one architecture.

## 12. Risks and mitigations

- **Mobile GPU and memory limits:** profile early, use LOD, texture budgets, instancing and district streaming.
- **Touch-camera conflicts:** test control layouts on physical devices; allow sensitivity and layout tuning.
- **Memory leaks:** explicitly dispose geometries, materials, textures and event subscriptions.
- **Save conflicts:** versioned snapshots, revisions, timestamps and explicit conflict UI.
- **Over-engineering:** implement only systems required by the vertical slice; expand behind stable interfaces.
- **Third-party service dependence:** local play and local saves must work without Supabase availability.
- **Public repository exposure:** keep secrets out of source control and verify asset redistribution rights.

## 13. Alternatives considered

- **Godot Web export:** capable engine, but this project prioritises browser-native integration and a maintainable web stack.
- **Raw WebGL:** too much engine work for the project scope.
- **React-driven 3D scene:** avoid coupling render updates to React reconciliation; use Three.js directly.

## Implementation status (foundation and touch input, 2027-01-02)

Built and tested: the engine loop and renderer lifecycle, the physics wrapper, action-based input for
keyboard, mouse, wheel and touch, the asset cache, the scene manager, the player controller, the orbit
camera, the technical test scene, narrative logic (conditions, effects, dialogue validation, missions),
the save schema, migrations, the IndexedDB store, and the cloud boundary (reports "not configured").
See `CHANGELOG.md` and `README.md` for the current list.

Not built yet: dialogue, mission and evidence UI; the phone and photography; interaction prompts;
Eastbank content; camera collision; gamepad; audio; a settings UI; cloud saves.

### Layout: where the code departs from the proposed tree
- `src/ui/theme/` holds the design tokens (brand `tokens/unified.json`). The proposed tree has no theme folder.
- `src/ui/touch/` holds the touch overlay and the touch-device check. The proposed tree has no touch folder.
- `src/engine/input/` holds the input manager, the bindings and the pure stick maths, not separate per-device adapters yet.
- `src/narrative/flags/`, `src/narrative/state/` and `src/narrative/missions/` hold the flag effects, the combined advance step and mission progression.
- `src/world/environment/DevTestScene.ts` is a technical test scene, not a district. Districts are not built yet.
- `src/data/schemas/` holds the Zod schemas, and `src/data/content/` and `src/data/config/` hold validated content and configuration. Save schemas live with the save system in `src/systems/save/`.
- `src/app/` holds the composition root (`Game.ts`), the React shell and the runtime-stats store. Gameplay and narrative code never import from `src/app/`.
- Empty documented folders carry a `.gitkeep` until their first file exists.

### Input in code
- Gameplay reads semantic actions only. The action IDs in `src/data/schemas/input.ts` are directional
  (`moveForward`, `moveBackward`, `moveLeft`, `moveRight`, `sprint`, `lookLeft`, and so on). The example
  list in section 6 (`move`, `look`, `run`) is a naming guide. `interact`, `openPhone`, `capturePhoto`
  and `openJournal` are defined as of 0.3.0-alpha.1. `pause` is not a gameplay action: the shell owns it (D29).
- `InputManager` combines keyboard codes, canvas pointers, the wheel, and the touch overlay into an
  `InputState` (held actions, look delta and zoom). Gameplay reads it once per fixed step.
- Touch: a virtual stick and a Run hold come from the React overlay through `Game.setTouchStick` and
  `Game.setTouchRun`. One finger on the view looks. Two fingers pinch to zoom. The overlay renders only
  on coarse-pointer devices.
- The stick is digital. A direction is held or not; there is no analogue speed yet.

### Dependency direction
`shared` and `data` are leaves. `narrative` depends on `data` and `shared`, never on rendering. `engine`
depends on `shared` and defines the `SceneModule` contract. `gameplay` and `world` depend on `engine`.
`app` wires everything. `ui` depends on `app`'s stats store and on `engine/input` for the touch maths.
Checked by inspection, not by tooling: the build does not detect import cycles, so an automated cycle
check is an open item.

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
