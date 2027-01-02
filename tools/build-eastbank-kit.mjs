/**
 * Generates the Eastbank pilot kit: placeholder GLB modules, not final art.
 *
 *   node tools/build-eastbank-kit.mjs [outDir]
 *
 * Metres, +Y up, +Z front. Standard library only: three's GLTFExporter needs the browser's
 * FileReader, which Node does not have. Output holds no dates or random values, so the same
 * script always writes the same bytes. Conventions: docs/ASSET_PIPELINE.md.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_OUT = fileURLToPath(new URL('../public/assets/models/eastbank/', import.meta.url));

/** Neutral placeholder greys (linear). The Eastbank palette is undecided. */
const GREYS = {
  'placeholder-wall': 0.55,
  'placeholder-trim': 0.35,
  'placeholder-glass': 0.08,
  'placeholder-metal': 0.2,
  'placeholder-door': 0.25,
  'placeholder-fabric': 0.4,
  'placeholder-sign': 0.7,
  'collision-proxy': 0.5,
};

// --- Shapes. A shape is a material name and a list of flat convex faces, wound anticlockwise. ---

/** Axis-aligned box. `frontDrop` lowers the +Z end, which makes a sloped bar or canopy. */
function box(material, min, max, frontDrop = 0) {
  const corner = (x, y, z) => [
    x ? max[0] : min[0],
    (y ? max[1] : min[1]) - (z ? frontDrop : 0),
    z ? max[2] : min[2],
  ];
  const faces = [
    [corner(1, 0, 1), corner(1, 0, 0), corner(1, 1, 0), corner(1, 1, 1)],
    [corner(0, 0, 0), corner(0, 0, 1), corner(0, 1, 1), corner(0, 1, 0)],
    [corner(0, 1, 1), corner(1, 1, 1), corner(1, 1, 0), corner(0, 1, 0)],
    [corner(0, 0, 0), corner(1, 0, 0), corner(1, 0, 1), corner(0, 0, 1)],
    [corner(0, 0, 1), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1)],
    [corner(1, 0, 0), corner(0, 0, 0), corner(0, 1, 0), corner(1, 1, 0)],
  ];
  return { material, faces };
}

/** Upright cylinder on the Y axis. */
function cylinder(material, radius, minY, maxY, segments = 16) {
  const ring = (y) =>
    Array.from({ length: segments }, (_, i) => {
      const angle = (i / segments) * Math.PI * 2;
      return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    });
  const low = ring(minY);
  const high = ring(maxY);
  const sides = low.map((point, i) => {
    const next = (i + 1) % segments;
    return [low[next], point, high[i], high[next]];
  });
  return { material, faces: [...sides, low, [...high].reverse()] };
}

// --- Nodes ---

const decor = (name, shapes) => ({ name: `decor_${name}`, role: 'decor', shapes });

/** `origin` is the node's own pivot, such as a hinge. Its shapes are relative to it. */
const interactive = (name, origin, shapes) => ({
  name: `interactive_${name}`,
  role: 'interactive',
  translation: origin,
  shapes,
});

/** One node per box, centred on its own origin, so a cuboid collider can be read straight off it. */
const collision = (boxes) =>
  boxes.map(([min, max], index) => {
    const halfExtents = min.map((low, axis) => (max[axis] - low) / 2);
    return {
      name: `collision_${String(index + 1).padStart(2, '0')}`,
      role: 'collision',
      translation: min.map((low, axis) => (low + max[axis]) / 2),
      halfExtents,
      shapes: [
        box(
          'collision-proxy',
          halfExtents.map((half) => -half),
          halfExtents,
        ),
      ],
    };
  });

// --- Modules. The manifest (src/data/content/eastbankKit.ts) declares pivot and bounds; tests compare. ---

function facadeBay() {
  return [
    decor('facade', [
      box('placeholder-wall', [-2, 0, -0.3], [2, 0.9, 0.1]),
      box('placeholder-wall', [-2, 0.9, -0.3], [-1.2, 2.4, 0.1]),
      box('placeholder-wall', [1.2, 0.9, -0.3], [2, 2.4, 0.1]),
      box('placeholder-wall', [-2, 2.4, -0.3], [2, 3.2, 0.1]),
      box('placeholder-glass', [-1.2, 0.9, -0.15], [1.2, 2.4, -0.1]),
      box('placeholder-trim', [-0.04, 0.9, -0.1], [0.04, 2.4, -0.04]),
      box('placeholder-trim', [-1.3, 0.8, 0.1], [1.3, 0.9, 0.3]),
      box('placeholder-trim', [-2, 3.05, 0.1], [2, 3.2, 0.16]),
    ]),
    ...collision([
      [
        [-2, 0, -0.3],
        [2, 3.2, 0.1],
      ],
    ]),
  ];
}

function shopfront() {
  return [
    decor('shopfront', [
      box('placeholder-wall', [-2, 2.35, -0.3], [2, 3.6, 0.1]),
      box('placeholder-wall', [-2, 0, -0.3], [-1.8, 2.35, 0.1]),
      box('placeholder-wall', [-1.8, 0, -0.3], [0.5, 0.5, 0.1]),
      box('placeholder-wall', [0.5, 0, -0.3], [0.7, 2.35, 0.1]),
      box('placeholder-wall', [0.7, 2.2, -0.3], [1.7, 2.35, 0.1]),
      box('placeholder-wall', [1.7, 0, -0.3], [2, 2.35, 0.1]),
      box('placeholder-glass', [-1.8, 0.5, -0.1], [0.5, 2.35, -0.05]),
      box('placeholder-trim', [-0.69, 0.5, -0.05], [-0.61, 2.35, 0]),
      box('placeholder-sign', [-1.8, 2.9, 0.1], [1.8, 3.45, 0.3]),
    ]),
    interactive(
      'door',
      [0.7, 0, -0.05],
      [
        box('placeholder-door', [0, 0, -0.03], [1, 2.2, 0.03]),
        box('placeholder-metal', [0.85, 0.95, 0.03], [0.9, 1.25, 0.08]),
      ],
    ),
    ...collision([
      [
        [-2, 0, -0.3],
        [2, 3.6, 0.1],
      ],
    ]),
  ];
}

/** Approached from the front (+Z), climbing towards the back. */
function stairRun() {
  const steps = 10;
  const rise = 0.16;
  const tread = 0.28;
  const front = (steps * tread) / 2;
  const railTopAtBack = 2.7;
  const railTopAt = (z) => railTopAtBack - (z + front) * (rise / tread);

  const stepBoxes = Array.from({ length: steps }, (_, i) => [
    [-0.75, 0, front - tread * (i + 1)],
    [0.75, rise * (i + 1), front - tread * i],
  ]);
  const rails = [-0.7, 0.7].flatMap((x) => [
    box(
      'placeholder-metal',
      [x - 0.03, railTopAtBack - 0.06, -front],
      [x + 0.03, railTopAtBack, front],
      steps * rise,
    ),
    ...[0, 4, 9].map((step) => {
      const z = front - tread * (step + 0.5);
      return box(
        'placeholder-metal',
        [x - 0.02, rise * (step + 1), z - 0.02],
        [x + 0.02, railTopAt(z) - 0.03, z + 0.02],
      );
    }),
  ]);
  return [
    decor(
      'steps',
      stepBoxes.map(([min, max]) => box('placeholder-wall', min, max)),
    ),
    decor('handrails', rails),
    ...collision(stepBoxes),
  ];
}

function bollard() {
  return [
    decor('bollard', [
      cylinder('placeholder-metal', 0.08, 0, 0.9),
      cylinder('placeholder-trim', 0.1, 0.7, 0.8),
    ]),
    ...collision([
      [
        [-0.1, 0, -0.1],
        [0.1, 0.9, 0.1],
      ],
    ]),
  ];
}

function awning() {
  return [
    decor('awning', [
      box('placeholder-fabric', [-2, 0.42, 0], [2, 0.5, 1.17], 0.3),
      box('placeholder-fabric', [-2, 0, 1.17], [2, 0.2, 1.2]),
      box('placeholder-metal', [-1.82, 0.38, 0], [-1.78, 0.42, 1.17], 0.3),
      box('placeholder-metal', [1.78, 0.38, 0], [1.82, 0.42, 1.17], 0.3),
    ]),
    ...collision([
      [
        [-2, 0, 0],
        [2, 0.5, 1.2],
      ],
    ]),
  ];
}

const MODULES = {
  'facade-bay': facadeBay,
  shopfront,
  'stair-run': stairRun,
  bollard,
  awning,
};

// --- GLB writer (glTF 2.0) ---

const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;

function faceNormal([a, b, c]) {
  const u = b.map((value, i) => value - a[i]);
  const v = c.map((value, i) => value - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n);
  return n.map((value) => value / length);
}

function toGlb(id, nodes) {
  const gltf = {
    asset: { version: '2.0', generator: 'tools/build-eastbank-kit.mjs' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: id, children: nodes.map((_, i) => i + 1), extras: { status: 'placeholder' } }],
    meshes: [],
    materials: [],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  const chunks = [];
  let byteLength = 0;

  function addAccessor(array, type, target, extra = {}) {
    const bytes = Buffer.from(array.buffer);
    const padded = Buffer.concat([bytes, Buffer.alloc(-bytes.length & 3)]);
    gltf.bufferViews.push({
      buffer: 0,
      byteOffset: byteLength,
      byteLength: bytes.length,
      target,
    });
    chunks.push(padded);
    byteLength += padded.length;
    gltf.accessors.push({
      bufferView: gltf.bufferViews.length - 1,
      componentType: array instanceof Float32Array ? FLOAT : UNSIGNED_SHORT,
      count: type === 'VEC3' ? array.length / 3 : array.length,
      type,
      ...extra,
    });
    return gltf.accessors.length - 1;
  }

  function materialIndex(name) {
    const existing = gltf.materials.findIndex((material) => material.name === name);
    if (existing >= 0) return existing;
    const isProxy = name === 'collision-proxy';
    const grey = GREYS[name];
    gltf.materials.push({
      name,
      pbrMetallicRoughness: {
        baseColorFactor: [grey, grey, grey, isProxy ? 0.25 : 1],
        metallicFactor: 0,
        roughnessFactor: 0.85,
      },
      ...(isProxy ? { alphaMode: 'BLEND' } : {}),
    });
    return gltf.materials.length - 1;
  }

  function addPrimitive(material, faces) {
    const positions = [];
    const normals = [];
    const indices = [];
    for (const face of faces) {
      const base = positions.length / 3;
      const normal = faceNormal(face);
      for (const point of face) {
        positions.push(...point);
        normals.push(...normal);
      }
      for (let i = 1; i < face.length - 1; i += 1) indices.push(base, base + i, base + i + 1);
    }
    const position = new Float32Array(positions);
    const axis = (i) => position.filter((_, index) => index % 3 === i);
    return {
      attributes: {
        POSITION: addAccessor(position, 'VEC3', ARRAY_BUFFER, {
          min: [0, 1, 2].map((i) => Math.min(...axis(i))),
          max: [0, 1, 2].map((i) => Math.max(...axis(i))),
        }),
        NORMAL: addAccessor(new Float32Array(normals), 'VEC3', ARRAY_BUFFER),
      },
      indices: addAccessor(new Uint16Array(indices), 'SCALAR', ELEMENT_ARRAY_BUFFER),
      material: materialIndex(material),
    };
  }

  for (const { name, role, translation, halfExtents, shapes } of nodes) {
    const facesByMaterial = new Map();
    for (const { material, faces } of shapes) {
      facesByMaterial.set(material, [...(facesByMaterial.get(material) ?? []), ...faces]);
    }
    gltf.meshes.push({
      name,
      primitives: [...facesByMaterial].map(([material, faces]) => addPrimitive(material, faces)),
    });
    gltf.nodes.push({
      name,
      mesh: gltf.meshes.length - 1,
      ...(translation ? { translation } : {}),
      extras: { role, ...(halfExtents ? { halfExtents } : {}) },
    });
  }
  gltf.buffers.push({ byteLength });

  const json = Buffer.from(JSON.stringify(gltf));
  const jsonChunk = Buffer.concat([json, Buffer.alloc(-json.length & 3, ' ')]);
  const binChunk = Buffer.concat(chunks);
  const chunkHeader = (length, type) => {
    const header = Buffer.alloc(8);
    header.writeUInt32LE(length, 0);
    header.write(type, 4, 'latin1');
    return header;
  };
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'latin1');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonChunk.length + 8 + binChunk.length, 8);
  return Buffer.concat([
    header,
    chunkHeader(jsonChunk.length, 'JSON'),
    jsonChunk,
    chunkHeader(binChunk.length, 'BIN\0'),
    binChunk,
  ]);
}

const outDir = process.argv[2] ?? DEFAULT_OUT;
mkdirSync(outDir, { recursive: true });
for (const [name, createNodes] of Object.entries(MODULES)) {
  const glb = toGlb(`eastbank-${name}`, createNodes());
  writeFileSync(join(outDir, `${name}.glb`), glb);
  console.log(`${name}.glb  ${glb.length} bytes`);
}
