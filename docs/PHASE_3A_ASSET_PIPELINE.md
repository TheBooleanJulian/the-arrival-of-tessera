# Phase 3A — Eastbank Asset Pipeline

**Target milestone:** `0.4.0-alpha.1`  
**Status:** contract defined; asset production has not started.

## Objective

Replace selected Eastbank greybox primitives with a small, coherent modular kit while preserving the current route, collision intent and gameplay interaction IDs. The greybox remains a fallback and test fixture.

## Coordinate and export contract

- Units: metres.
- Up axis: +Y.
- Forward axis: +Z unless a per-asset manifest explicitly states otherwise.
- Apply object transforms before export; preserve authored pivot/origin semantics.
- Export GLB. Keep interactive meshes, decorative meshes and collision proxies separable.
- No runtime dependence on DCC object names; resolve stable manifest IDs.
- All assets carry source, creator, licence and modification metadata.

## Manifest record

Each asset record must include:
- stable `assetId` and semantic category;
- asset version and GLB path;
- source/licence attribution;
- dimensions and pivot;
- collision profile (`none`, `box`, `capsule`, `convex`, or named simplified mesh);
- material/texture references and texture dimensions;
- LOD availability;
- whether the asset is required or optional;
- owning chunk IDs.

## Initial Eastbank kit

| Kit | Initial components | Interaction |
|---|---|---|
| Street | road, kerb, pavement, drain | none |
| Residential | facade, corridor, connector, stair/landing | selected doors |
| Shopfront | facade, awning, shutter, blank sign | shop door |
| Courtyard | paving, low wall, planter, bench, tree | selected props |
| Set dressing | bins, bollards, lights, mailboxes | none initially |

Do not model every unique building. Use a small number of configurable modules with controlled variation.

## Performance targets (provisional, to be measured)

- Texture defaults: 512 px for small props, 1024 px for hero/large facade assets.
- Keep collision meshes simpler than render meshes.
- Prefer instancing for repeated static props when measured beneficial.
- Provide at least one lower-cost LOD for repeated or large assets.
- Avoid real-time ray tracing and expensive per-pixel effects.
- Record device, browser, viewport, scene, average/p95 frame time, memory, draw calls and active triangles in profiling notes.
- Do not set hard FPS pass thresholds until the baseline devices and browser matrix are selected.

## Pipeline gates

1. Manifest validation and missing-asset diagnostics.
2. Preview scene with scale, pivot, normals, materials and collision overlays.
3. GLB import test and resource-disposal test.
4. Greybox fallback when optional assets fail; fail-fast diagnostics for required assets.
5. Desktop and mobile profiling with chunk load/unload soak test.
6. Art review against grounded stylised realism and approved palette.

## Not included

- Five-district production modelling.
- NPC rigs, facial animation or cinematics.
- Traffic simulation.
- Full interior furnishing.
- Procedural city generation.

Those are downstream tasks, not prerequisites for the first Eastbank production kit.
