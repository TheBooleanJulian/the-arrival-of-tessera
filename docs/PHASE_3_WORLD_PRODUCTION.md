# Phase 3 — World Production

**Status:** World-space foundation and district blockout targets implemented; production environments are not complete.

## Scope

Establish modular, streamable district spaces without building five finished open-world districts before the vertical slice is proven. Eastbank remains the first production priority.

## Delivered in this branch

- Validated district-world and chunk metadata with local origins, bounds, asset keys and neighbour references.
- One starter chunk manifest for each canonical district: Eastbank, Meridian Central, Foundry, Northpoint and Old Harbour.
- A bounded asynchronous chunk streamer with cancellation, unload and stale-load disposal semantics.
- A lightweight primitive blockout scene with distinct district visual-kit palettes. These are layout placeholders, not final assets.
- Unit tests for district coverage, invalid chunk links, chunk load/unload and stale asynchronous completion.

## Production rules

- Build modular GLB kits with consistent metre scale, documented pivots and separate collision proxies.
- Keep interactive objects separate from decorative meshes.
- Stream only the active district and nearby required chunks; prefetch neighbours as an optimisation, never a correctness dependency.
- Unload chunk-owned GPU resources and physics bodies deterministically.
- Use instancing for repeated street furniture and facade details where profiling supports it.
- Establish LOD, texture and draw-call budgets against representative desktop and mobile devices.
- Avoid a full city simulation. NPC schedules and local events remain authored and scoped to story needs.
- District state changes presentation or authored events; it does not procedurally simulate a city economy.

## Not yet complete

- Eastbank production geometry, street layout, interiors, NPCs, traffic, transit and props.
- GLB asset kits, materials, lighting and ambient audio.
- Chunk scene assembly with real asset and collider registration.
- Camera collision/occlusion and interior transitions.
- Neighbourhood navigation, landmarks and traversal testing.
- Device profiling, LOD tuning and memory budgets on physical mobile hardware.
- Mission, dialogue, camera and evidence integration in the playable Eastbank slice.

## Exit criteria

Phase 3 is complete only when the Eastbank route is a coherent navigable environment, district chunk transitions do not leak GPU/physics resources, and representative desktop/mobile performance has been measured. Other districts can remain staged as validated blockout manifests until production is justified.

## Validation

Added unit tests cover manifest validation and streamer lifecycle. Run `npm run verify` before merge. These foundations are not evidence that the world has been built or performance-tested.


## Additional implementation pass

- Added an injected chunk scene assembler. It resolves each manifest asset key, installs the resulting Three.js objects, registers fixed Rapier cuboid colliders, and returns an idempotent unload handle.
- The assembler disposes scene resources and removes registered physics bodies on normal unload or failed/aborted installation.
- Improved the district blockout target with fixed collision proxies for the ground and building masses. It now restores the scene's previous background and removes its physics bodies during unload.

These changes complete more of the reusable streaming/assembly infrastructure, but they do not complete the Eastbank production environment or make the blockout scene player-navigable. Asset definitions, a production Eastbank route, player/camera integration and physical-device profiling remain outstanding.


## Phase 3A — production asset pipeline contract

The first production asset milestone is a reusable Eastbank kit, not a full district build. The greybox remains the spatial reference and must stay playable while assets are swapped in.

### Asset contract

- Author in metres, with +Y up and a documented forward axis. Export GLB with transforms applied and origins/pivots documented per asset class.
- Keep render meshes separate from collision proxies. Collision must be low-complexity and authored as named primitives or simplified meshes.
- Use stable IDs matching chunk manifest asset keys; never derive IDs from filenames at runtime.
- Required metadata: asset ID, version, category, source file, licence/creator, dimensions, pivot, collision profile, texture set, LOD availability and optionality.
- Keep texture targets at 512–1024 px for ordinary props; permit higher only with a documented close-up need and device budget evidence.
- Provide LOD0/LOD1 for repeated or large objects. Instancing is preferred for repeated static props where it improves measured draw calls.
- Avoid baked-in lighting on reusable assets unless the asset is explicitly a lightmap-baked scene component.

### Eastbank first kit

1. Street/footpath/kerb modular segments.
2. HDB-like residential facade modules and stair/connector modules.
3. Shopfront facade, awning, shutters and signage blanks.
4. Courtyard paving, wall, bench, planter and tree variants.
5. Doors/windows as separate interaction-capable objects.

### Acceptance gates

- Asset manifest validates before loading.
- Every required asset key resolves; optional missing assets produce a visible diagnostic and safe placeholder.
- Collision profile and pivot are checked in an asset preview scene.
- Unload releases geometries, materials, textures and physics bodies owned by the chunk.
- Representative desktop and mobile memory, frame-time and draw-call measurements are recorded before raising budgets.
- Greybox fallback remains available if an asset fails to load.

No asset production is claimed by this contract. Modelling begins only after the Eastbank route and interaction bounds are accepted.


## Asset pipeline and Phase 3A

See [PHASE_3A_ASSET_PIPELINE.md](./PHASE_3A_ASSET_PIPELINE.md) for the production asset contract and [NEXT_WORK_SEQUENCE.md](./NEXT_WORK_SEQUENCE.md) for dependency order and blockers.
