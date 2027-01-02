import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { SceneContext } from '@/engine/scene/SceneManager';
import type { WorldChunk } from '@/data/schemas/worldSpace';
import { ChunkSceneAssembler } from '@/world/streaming/ChunkSceneAssembler';

describe('ChunkSceneAssembler', () => {
  it('installs resolved objects and fixed colliders, then unloads both', async () => {
    const scene = new THREE.Scene();
    const body = {};
    const createRigidBody = vi.fn(() => body);
    const createCollider = vi.fn();
    const removeRigidBody = vi.fn();
    const context = {
      scene,
      physics: { world: { createRigidBody, createCollider, removeRigidBody } },
    } as unknown as SceneContext;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    const assembler = new ChunkSceneAssembler(context, () =>
      Promise.resolve({
        createObject: () => mesh,
        colliders: [{ center: [2, 0, 0], halfExtents: [1, 1, 1] }],
      }),
    );
    const chunk: WorldChunk = {
      id: 'eastbank-a',
      districtId: 'eastbank',
      label: 'Block A',
      origin: [10, 0, 5],
      bounds: [20, 10, 20],
      assetKeys: ['block-a'],
      neighbours: [],
    };

    const handle = await assembler.load(chunk, new AbortController().signal);
    expect(scene.children).toHaveLength(1);
    expect(createRigidBody).toHaveBeenCalledOnce();
    expect(createCollider).toHaveBeenCalledOnce();
    handle.unload();
    handle.unload();

    expect(scene.children).toHaveLength(0);
    expect(removeRigidBody).toHaveBeenCalledOnce();
  });

  it('does not install a chunk when its signal is already aborted', async () => {
    const scene = new THREE.Scene();
    const context = {
      scene,
      physics: {
        world: { createRigidBody: vi.fn(), createCollider: vi.fn(), removeRigidBody: vi.fn() },
      },
    } as unknown as SceneContext;
    const assembler = new ChunkSceneAssembler(context, () =>
      Promise.resolve({ createObject: () => new THREE.Group() }),
    );
    const controller = new AbortController();
    controller.abort();
    const chunk: WorldChunk = {
      id: 'eastbank-a',
      districtId: 'eastbank',
      label: 'Block A',
      origin: [0, 0, 0],
      bounds: [20, 10, 20],
      assetKeys: ['block-a'],
      neighbours: [],
    };

    await expect(assembler.load(chunk, controller.signal)).rejects.toThrow(/cancelled/);
    expect(scene.children).toHaveLength(0);
  });
});
