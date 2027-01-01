import RAPIER from '@dimforge/rapier3d-compat';
import { FIXED_STEP_SECONDS } from '../loop/GameLoop';

let initialisation: Promise<void> | null = null;

/** Loads the Rapier WASM module once. Safe to call from React StrictMode double-mounts. */
export function initPhysics(): Promise<void> {
  initialisation ??= RAPIER.init();
  return initialisation;
}

/**
 * Owns the Rapier world. Stepping happens on the fixed timestep from the game loop, never per
 * rendered frame, so gameplay does not depend on frame rate.
 */
export class PhysicsWorld {
  readonly world: RAPIER.World;
  private disposed = false;

  private constructor(world: RAPIER.World) {
    this.world = world;
  }

  static async create(gravity = { x: 0, y: -9.81, z: 0 }): Promise<PhysicsWorld> {
    await initPhysics();
    const world = new RAPIER.World(gravity);
    world.timestep = FIXED_STEP_SECONDS;
    return new PhysicsWorld(world);
  }

  step(): void {
    this.assertAlive();
    this.world.step();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.world.free();
  }

  private assertAlive(): void {
    if (this.disposed) throw new Error('PhysicsWorld used after dispose');
  }
}
