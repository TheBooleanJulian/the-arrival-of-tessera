import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssetCache } from '@/engine/assets/AssetCache';
import { PhysicsWorld } from '@/engine/physics/PhysicsWorld';
import { SceneManager, type SceneContext, type SceneModule } from '@/engine/scene/SceneManager';
import {
  PLAYER_CENTER_HEIGHT,
  PLAYER_RADIUS,
  PlayerController,
} from '@/gameplay/player/PlayerController';
import { WALK_SPEED } from '@/gameplay/player/playerMovement';
import { createEventBus } from '@/shared/events/eventBus';
import type { GameEvents } from '@/shared/events/gameEvents';

const STEP = 1 / 60;

/** Ground top at y = 0, matching the dev test scene. */
function addGround(physics: PhysicsWorld): void {
  const body = physics.world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0),
  );
  physics.world.createCollider(RAPIER.ColliderDesc.cuboid(50, 0.5, 50), body);
}

/** A wall whose near face sits at z = -2. */
function addWall(physics: PhysicsWorld): void {
  const body = physics.world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(0, 1, -2.25),
  );
  physics.world.createCollider(RAPIER.ColliderDesc.cuboid(5, 1, 0.25), body);
}

describe('physics and player controller', () => {
  let physics: PhysicsWorld | null = null;

  afterEach(() => {
    physics?.dispose();
    physics = null;
  });

  it('lets the player fall onto the ground and become grounded', async () => {
    physics = await PhysicsWorld.create();
    addGround(physics);
    const player = new PlayerController(physics.world, new THREE.Vector3(0, 3, 0));

    for (let i = 0; i < 120; i++) {
      player.fixedUpdate({ x: 0, z: 0 }, STEP);
      physics.step();
    }

    expect(player.isGrounded).toBe(true);
    expect(player.position.y).toBeCloseTo(PLAYER_CENTER_HEIGHT, 1);
    player.dispose();
  });

  it('is stopped by a wall and does not pass through it', async () => {
    physics = await PhysicsWorld.create();
    addGround(physics);
    addWall(physics);
    const player = new PlayerController(
      physics.world,
      new THREE.Vector3(0, PLAYER_CENTER_HEIGHT, 0),
    );

    for (let i = 0; i < 180; i++) {
      player.fixedUpdate({ x: 0, z: -WALK_SPEED }, STEP);
      physics.step();
    }

    // The wall's near face is at z = -2. The capsule centre must stay on the near side, give or take the skin.
    expect(player.position.z).toBeGreaterThan(-2 - PLAYER_RADIUS - 0.1);
    expect(player.position.z).toBeLessThan(0);
    player.dispose();
  });

  it('interpolates between the last two simulation positions', async () => {
    physics = await PhysicsWorld.create();
    addGround(physics);
    const player = new PlayerController(
      physics.world,
      new THREE.Vector3(0, PLAYER_CENTER_HEIGHT, 0),
    );
    player.fixedUpdate({ x: 0, z: -WALK_SPEED }, STEP);
    physics.step();
    const start = player.position;
    player.fixedUpdate({ x: 0, z: -WALK_SPEED }, STEP);
    physics.step();
    const end = player.position;

    const mid = player.interpolate(0.5, new THREE.Vector3());
    expect(mid.z).toBeCloseTo((start.z + end.z) / 2, 6);
    player.dispose();
  });
});

describe('scene manager', () => {
  let physics: PhysicsWorld | null = null;

  afterEach(() => {
    physics?.dispose();
    physics = null;
  });

  function makeContext(physics: PhysicsWorld): {
    context: SceneContext;
    events: ReturnType<typeof createEventBus<GameEvents>>;
  } {
    const events = createEventBus<GameEvents>();
    const context: SceneContext = {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(60, 1, 0.1, 100),
      physics,
      assets: new AssetCache(),
      events,
    };
    return { context, events };
  }

  function fakeScene(
    id: string,
    options: { fail?: boolean; delayMs?: number } = {},
  ): SceneModule & {
    unloaded: ReturnType<typeof vi.fn>;
  } {
    const unloaded = vi.fn();
    return {
      id,
      unloaded,
      load: () =>
        new Promise<void>((resolve, reject) => {
          setTimeout(
            () => (options.fail ? reject(new Error(`${id} failed`)) : resolve()),
            options.delayMs ?? 0,
          );
        }),
      fixedUpdate: () => undefined,
      frameUpdate: () => undefined,
      unload: () => {
        unloaded();
      },
    };
  }

  it('loads a scene, announces it, and unloads it when another replaces it', async () => {
    physics = await PhysicsWorld.create();
    const { context, events } = makeContext(physics);
    const loaded: string[] = [];
    const unloadedIds: string[] = [];
    events.on('scene.loaded', ({ sceneId }) => loaded.push(sceneId));
    events.on('scene.unloaded', ({ sceneId }) => unloadedIds.push(sceneId));
    const manager = new SceneManager(context);

    const first = fakeScene('first');
    const second = fakeScene('second');
    await manager.activate(first);
    await manager.activate(second);

    expect(loaded).toEqual(['first', 'second']);
    expect(unloadedIds).toEqual(['first']);
    expect(first.unloaded).toHaveBeenCalledOnce();
    expect(second.unloaded).not.toHaveBeenCalled();
    expect(manager.activeSceneId).toBe('second');
    manager.dispose();
    physics.dispose();
    physics = null;
  });

  it('cancels a slower load that is superseded, and unloads its partial state', async () => {
    physics = await PhysicsWorld.create();
    const { context, events } = makeContext(physics);
    const loaded: string[] = [];
    events.on('scene.loaded', ({ sceneId }) => loaded.push(sceneId));
    const manager = new SceneManager(context);

    const slow = fakeScene('slow', { delayMs: 30 });
    const fast = fakeScene('fast', { delayMs: 0 });
    const slowActivation = manager.activate(slow);
    await manager.activate(fast);
    await slowActivation;

    expect(loaded).toEqual(['fast']);
    expect(slow.unloaded).toHaveBeenCalledOnce();
    expect(manager.activeSceneId).toBe('fast');
    manager.dispose();
    physics.dispose();
    physics = null;
  });

  it('reports a failed load, cleans it up, and keeps the previous scene running', async () => {
    physics = await PhysicsWorld.create();
    const { context, events } = makeContext(physics);
    const failures: string[] = [];
    events.on('scene.failed', ({ message }) => failures.push(message));
    const manager = new SceneManager(context);
    const good = fakeScene('good');
    await manager.activate(good);

    const bad = fakeScene('bad', { fail: true });
    await expect(manager.activate(bad)).rejects.toThrow('bad failed');

    expect(failures).toEqual(['bad failed']);
    expect(bad.unloaded).toHaveBeenCalledOnce();
    expect(manager.activeSceneId).toBe('good');
    manager.dispose();
    physics.dispose();
    physics = null;
  });
});
