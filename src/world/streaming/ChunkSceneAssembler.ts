import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { WorldChunk } from '@/data/schemas/worldSpace';
import type { SceneContext } from '@/engine/scene/SceneManager';
import type { ChunkHandle } from './ChunkStreamer';

export interface ChunkColliderDefinition {
  center: readonly [number, number, number];
  halfExtents: readonly [number, number, number];
}

export interface ChunkAssetDefinition {
  /** Creates a fresh scene object. The assembler owns and disposes it after installation. */
  createObject(): THREE.Object3D;
  colliders?: readonly ChunkColliderDefinition[];
}

export type ChunkAssetResolver = (
  key: string,
  signal: AbortSignal,
) => Promise<ChunkAssetDefinition>;

/**
 * Converts authored chunk asset keys into scene objects and fixed Rapier colliders.
 * Asset resolution is injected so GLTF loading, caching and content hosting stay outside world rules.
 */
export class ChunkSceneAssembler {
  constructor(
    private readonly context: SceneContext,
    private readonly resolveAsset: ChunkAssetResolver,
  ) {}

  async load(chunk: WorldChunk, signal: AbortSignal): Promise<ChunkHandle> {
    const root = new THREE.Group();
    root.name = 'chunk:' + chunk.id;
    root.position.set(...chunk.origin);
    const bodies: RAPIER.RigidBody[] = [];
    const objects: THREE.Object3D[] = [];

    try {
      const definitions = await Promise.all(
        chunk.assetKeys.map((key) => this.resolveAsset(key, signal)),
      );
      if (signal.aborted) throw new DOMException('Chunk load cancelled: ' + chunk.id, 'AbortError');

      for (const definition of definitions) {
        const object = definition.createObject();
        objects.push(object);
        root.add(object);
        for (const collider of definition.colliders ?? []) {
          const body = this.context.physics.world.createRigidBody(
            RAPIER.RigidBodyDesc.fixed().setTranslation(
              chunk.origin[0] + collider.center[0],
              chunk.origin[1] + collider.center[1],
              chunk.origin[2] + collider.center[2],
            ),
          );
          this.context.physics.world.createCollider(
            RAPIER.ColliderDesc.cuboid(...collider.halfExtents),
            body,
          );
          bodies.push(body);
        }
      }

      if (signal.aborted) throw new DOMException('Chunk load cancelled: ' + chunk.id, 'AbortError');
      this.context.scene.add(root);
      let unloaded = false;
      return {
        id: chunk.id,
        unload: () => {
          if (unloaded) return;
          unloaded = true;
          this.context.scene.remove(root);
          for (const body of bodies) this.context.physics.world.removeRigidBody(body);
          for (const object of objects) disposeTree(object);
        },
      };
    } catch (error) {
      for (const body of bodies) this.context.physics.world.removeRigidBody(body);
      for (const object of objects) disposeTree(object);
      throw error;
    }
  }
}

function disposeTree(root: THREE.Object3D): void {
  root.traverse((object) => {
    const renderable = object as THREE.Mesh;
    renderable.geometry?.dispose();
    const material = renderable.material;
    if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
    else material?.dispose();
  });
}
