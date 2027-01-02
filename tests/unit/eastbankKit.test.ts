/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EASTBANK_KIT } from '@/data/content/eastbankKit';
import { AssetKitSchema, type AssetKitModule } from '@/data/schemas/assetKit';

const GLB_DIR = 'public/assets/models/eastbank';
const TOLERANCE_DIGITS = 4;

const readModule = (module: AssetKitModule): Buffer => readFileSync(join('public', module.file));

function build(outDir: string): void {
  execFileSync(process.execPath, ['tools/build-eastbank-kit.mjs', outDir]);
}

/** Expected local bounds, derived only from the manifest's pivot and size. */
function expectedBounds({ pivot, bounds: [width, height, depth] }: AssetKitModule): THREE.Box3 {
  const minZ = pivot === 'base-centre' ? -depth / 2 : 0;
  return new THREE.Box3(
    new THREE.Vector3(-width / 2, 0, minZ),
    new THREE.Vector3(width / 2, height, minZ + depth),
  );
}

describe('Eastbank kit manifest', () => {
  it('is a small placeholder kit with unique ids', () => {
    const ids = EASTBANK_KIT.modules.map((module) => module.id);
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(ids.length).toBeLessThanOrEqual(6);
    expect(new Set(ids).size).toBe(ids.length);
    expect(EASTBANK_KIT.modules.every((module) => module.status === 'placeholder')).toBe(true);
  });

  it('declares positive bounds and at least one collision proxy for every module', () => {
    for (const module of EASTBANK_KIT.modules) {
      expect(module.bounds.every((size) => size > 0)).toBe(true);
      expect(module.collisionBoxes).toBeGreaterThanOrEqual(1);
    }
  });

  it('rejects duplicate ids, empty bounds and a missing collision proxy', () => {
    const [first] = EASTBANK_KIT.modules;
    const parse = (modules: unknown[]) =>
      AssetKitSchema.safeParse({ ...EASTBANK_KIT, modules }).success;
    expect(parse([first])).toBe(true);
    expect(parse([first, first])).toBe(false);
    expect(parse([{ ...first, bounds: [4, 0, 1] }])).toBe(false);
    expect(parse([{ ...first, collisionBoxes: 0 }])).toBe(false);
    expect(parse([{ ...first, collisionBoxes: undefined }])).toBe(false);
  });

  it('lists exactly the GLB files in the kit folder', () => {
    const files = readdirSync(GLB_DIR).filter((file) => file.endsWith('.glb'));
    expect(files.sort()).toEqual(EASTBANK_KIT.modules.map((m) => basename(m.file)).sort());
  });
});

describe.each(EASTBANK_KIT.modules)('GLB container: $id', (module) => {
  it('has a valid header and chunk lengths that match the file size', () => {
    const glb = readModule(module);
    expect(glb.toString('ascii', 0, 4)).toBe('glTF');
    expect(glb.readUInt32LE(4)).toBe(2);
    expect(glb.readUInt32LE(8)).toBe(glb.length);

    const jsonLength = glb.readUInt32LE(12);
    expect(glb.toString('ascii', 16, 20)).toBe('JSON');
    const binHeader = 20 + jsonLength;
    const binLength = glb.readUInt32LE(binHeader);
    expect(glb.toString('latin1', binHeader + 4, binHeader + 8)).toBe('BIN\0');
    expect(jsonLength % 4).toBe(0);
    expect(binLength % 4).toBe(0);
    expect(binHeader + 8 + binLength).toBe(glb.length);
  });
});

describe.each(EASTBANK_KIT.modules)('GLB content: $id', (module) => {
  let root: THREE.Group;
  let meshes: THREE.Mesh[];
  let roleNodes: THREE.Object3D[];

  beforeAll(async () => {
    const bytes = new Uint8Array(readModule(module));
    root = (await new GLTFLoader().parseAsync(bytes.buffer, '')).scene;
    root.updateMatrixWorld(true);
    meshes = [];
    root.traverse((object) => {
      if (object instanceof THREE.Mesh) meshes.push(object as THREE.Mesh);
    });
    roleNodes = root.getObjectByName(module.id)?.children ?? [];
  });

  const withRole = (role: string) => roleNodes.filter((node) => node.userData['role'] === role);

  it('gives every node one role, shown in both its name and its extras', () => {
    expect(roleNodes.length).toBeGreaterThan(0);
    for (const node of roleNodes) {
      expect(['decor', 'interactive', 'collision']).toContain(node.userData['role']);
      expect(node.name.startsWith(`${String(node.userData['role'])}_`)).toBe(true);
    }
    expect(withRole('interactive').map((node) => node.name)).toEqual(module.interactiveNodes);
  });

  it('has visible geometry that fills the declared bounds around the declared pivot', () => {
    const actual = new THREE.Box3();
    for (const node of [...withRole('decor'), ...withRole('interactive')]) {
      actual.expandByObject(node, true);
    }
    const expected = expectedBounds(module);
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(actual.min[axis]).toBeCloseTo(expected.min[axis], TOLERANCE_DIGITS);
      expect(actual.max[axis]).toBeCloseTo(expected.max[axis], TOLERANCE_DIGITS);
    }
  });

  it('has the declared collision boxes, inside the bounds and usable as cuboids', () => {
    const proxies = withRole('collision');
    expect(proxies.map((node) => node.name)).toEqual(
      Array.from(
        { length: module.collisionBoxes },
        (_, index) => `collision_${String(index + 1).padStart(2, '0')}`,
      ),
    );
    const limit = expectedBounds(module).expandByScalar(1e-4);
    for (const node of proxies) {
      const box = new THREE.Box3().setFromObject(node, true);
      expect(limit.containsBox(box)).toBe(true);
      const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5).toArray();
      const centre = box.getCenter(new THREE.Vector3()).toArray();
      const declared = node.userData['halfExtents'] as number[];
      half.forEach((value, i) => expect(value).toBeCloseTo(declared[i]!, TOLERANCE_DIGITS));
      centre.forEach((value, i) =>
        expect(value).toBeCloseTo(node.position.toArray()[i]!, TOLERANCE_DIGITS),
      );
    }
  });

  it('uses named materials in neutral grey only', () => {
    for (const mesh of meshes) {
      const material = mesh.material as THREE.MeshStandardMaterial;
      expect(material.name).toMatch(/^(placeholder|collision)-[a-z]+$/);
      expect(material.color.r).toBe(material.color.g);
      expect(material.color.g).toBe(material.color.b);
    }
  });

  it('has outward-facing triangles whose normals agree with their winding', () => {
    const [a, b, c, n] = Array.from({ length: 4 }, () => new THREE.Vector3()) as [
      THREE.Vector3,
      THREE.Vector3,
      THREE.Vector3,
      THREE.Vector3,
    ];
    for (const { geometry } of meshes) {
      const position = geometry.getAttribute('position');
      const normal = geometry.getAttribute('normal');
      const index = geometry.getIndex()!;
      let volume = 0;
      for (let i = 0; i < index.count; i += 3) {
        a.fromBufferAttribute(position, index.getX(i));
        b.fromBufferAttribute(position, index.getX(i + 1));
        c.fromBufferAttribute(position, index.getX(i + 2));
        n.fromBufferAttribute(normal, index.getX(i));
        volume += a.dot(b.clone().cross(c)) / 6;
        const face = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        expect(face.dot(n)).toBeGreaterThan(0.9);
      }
      expect(volume).toBeGreaterThan(0);
    }
  });
});

describe('Eastbank kit generation', () => {
  const outDirs = [0, 1].map(() => mkdtempSync(join(tmpdir(), 'eastbank-kit-')));
  afterAll(() => outDirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

  it('writes identical bytes on every run, matching the committed files', () => {
    outDirs.forEach(build);
    for (const module of EASTBANK_KIT.modules) {
      const [first, second] = outDirs.map((dir) => readFileSync(join(dir, basename(module.file))));
      expect(first!.equals(second!)).toBe(true);
      expect(first!.equals(readModule(module))).toBe(true);
    }
  });
});
