# Asset Pipeline

**Status:** PILOT. The pipeline works for one small Eastbank kit. Everything in the kit is placeholder:
not final art, not canon, and not used by any scene yet. The Eastbank visual target and the
game palette are still open (decision register, question 7), so this kit does not settle them.

![Two shopfronts with awnings, two facade bays above them, a stair run and four bollards, all in plain grey](screenshots/eastbank-kit-preview.png)

_The pilot modules placed by hand in a temporary preview page, with collision proxies hidden. This is not a game scene._

## Files

| File | Role |
|---|---|
| `tools/build-eastbank-kit.mjs` | Generates the GLB files |
| `public/assets/models/eastbank/*.glb` | Generated output, committed. Never edit by hand |
| `src/data/schemas/assetKit.ts` | Zod schema for a kit manifest |
| `src/data/content/eastbankKit.ts` | The manifest: id, file, pivot, bounds, collision count, interactive nodes, status |
| `tests/unit/eastbankKit.test.ts` | Checks the manifest, the GLB files, and that the two agree |

## Regenerate

```sh
node tools/build-eastbank-kit.mjs            # writes public/assets/models/eastbank/
node tools/build-eastbank-kit.mjs some/dir   # writes somewhere else
```

The same script always writes the same bytes. A test rebuilds the kit twice and compares both runs with
the committed files, so a changed script with stale GLB files fails. To add or resize a module, change
the script and the manifest, then regenerate. Delete the GLB of a module you remove.

## Conventions

- **Scale and axes:** 1 unit is 1 metre. +Y is up. +Z is the front of the module.
- **Pivots:** the root origin is one of two positions, named in the manifest.
  - `base-centre`: centre of the footprint, at the bottom.
  - `back-bottom-centre`: centre of the back face, at the bottom. For parts mounted on a wall.
- **Bounds:** width (X), height (Y) and depth (Z) of the visible geometry. Collision proxies stay inside them.
- **Ids:** lowercase and hyphenated, prefixed with the district. The id is also the GLB root node name and
  is meant to become the chunk asset key.
- **Nodes:** each child of the root has one role, in its name prefix and in glTF `extras.role`
  (`userData.role` in Three.js).

| Role | Name | Use |
|---|---|---|
| `decor` | `decor_<part>` | Visible and never a gameplay target. May be merged or instanced |
| `interactive` | `interactive_<part>` | Visible, and gameplay may target it. Listed in the manifest. Its origin is its own pivot, such as a door hinge |
| `collision` | `collision_01`, `collision_02`, … | One box each. Must be hidden at runtime |

- **Collision proxies:** the node position is the box centre and `extras.halfExtents` holds the half sizes.
  These are the two values `ChunkColliderDefinition` needs. Proxies are unrotated boxes.
- **Materials:** named `placeholder-<surface>`: wall, trim, glass, metal, door, fabric, sign. All are
  neutral grey. No textures. Proxies use `collision-proxy`, which is see-through for debugging.

## Pilot modules

| Id | Size W × H × D (m) | Pivot | Collision | Notes |
|---|---|---|---|---|
| `eastbank-facade-bay` | 4 × 3.2 × 0.6 | base-centre | 1 box | Repeats every 4 m across and 3.2 m up |
| `eastbank-shopfront` | 4 × 3.6 × 0.6 | base-centre | 1 box | Door is `interactive_door`, pivoted at its hinge. The sign is blank |
| `eastbank-stair-run` | 1.5 × 2.7 × 2.8 | base-centre | 10 boxes | Climbs 1.6 m towards the back in 0.16 m steps. Two runs make one 3.2 m storey |
| `eastbank-bollard` | 0.2 × 0.9 × 0.2 | base-centre | 1 box | |
| `eastbank-awning` | 4 × 0.5 × 1.2 | back-bottom-centre | 1 box | Fits a shopfront at y = 2.35, z = 0.1, below the sign |

The wall face of the facade bay and the shopfront is at z = 0.1. Sills and signs project to z = 0.3.
Sizes are working values for the pilot, not approved dimensions.

## Why a small GLB writer

Three's `GLTFExporter` reads its output through the browser's `FileReader`, which Node does not have. Using
it would need a fake `FileReader`. The modules are flat-faced boxes and cylinders, so a short standard-library writer
is simpler and keeps the bytes under our control. Art made in a modelling tool can follow the same
conventions and manifest later. Only the generator would be replaced.

## Known limits

- Collision covers the main mass only: sills, signs and handrails have no proxy, and the shop
  doorway is solid because there is no interior.
- Faint dotted hairlines can show where wall boxes meet. Production meshes should be welded.
- Facade and shopfront backs are plain and meant to be unseen.
- No textures, UVs, LODs or instancing.

## Using the kit in a scene (not done)

1. An asset resolver for `ChunkSceneAssembler` that loads the GLB with `GLTFLoader`, removes the
   `collision_*` nodes, and returns them as `colliders`.
2. Placement data. A chunk lists asset keys only, and the assembler puts each asset at the chunk origin. Repeated
   or moved modules need a position and rotation per instance, applied to colliders too.
3. Rotated colliders. The assembler creates unrotated boxes only. Quarter turns can swap half sizes; other
   angles need a rotation on the body.
4. Ownership of shared geometry. The assembler disposes geometry and materials on unload, so a cached GLB
   must be cloned deeply per chunk or counted by reference.
5. Gameplay binding for `interactive_*` nodes.

## Not verified

- Not loaded in the game, and no player has walked on or into it. The stair step height is
  below the controller's 0.3 m limit on paper only.
- Viewed only as still images from desktop Chromium with software WebGL. No other browser, phone or tablet.
- No performance measurements.
- No review by the project owner yet. Style and proportions are not approved.
- Not run through the Khronos glTF validator.
