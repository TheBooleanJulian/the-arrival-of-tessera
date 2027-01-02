import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { PlanarVelocity } from './playerMovement';

export const PLAYER_RADIUS = 0.35;
/** Half the height of the capsule's straight section. Total height is 2 * (half + radius) = 1.6 m. */
export const PLAYER_HALF_HEIGHT = 0.45;
export const PLAYER_CENTER_HEIGHT = PLAYER_HALF_HEIGHT + PLAYER_RADIUS;

const GRAVITY = 9.81;
const TERMINAL_FALL_SPEED = 30;
const SKIN_WIDTH = 0.02;
const SNAP_TO_GROUND = 0.25;
const MAX_SLOPE_CLIMB = (45 * Math.PI) / 180;
const MIN_SLOPE_SLIDE = (30 * Math.PI) / 180;
const AUTOSTEP_HEIGHT = 0.3;
const AUTOSTEP_MIN_WIDTH = 0.2;

/**
 * Kinematic character controller: Rapier resolves collisions, slopes and small steps, and this
 * class owns the player's intent and vertical speed. The body is kinematic, so gameplay moves it
 * and physics never pushes it around.
 */
export class PlayerController {
  private readonly world: RAPIER.World;
  private readonly body: RAPIER.RigidBody;
  private readonly collider: RAPIER.Collider;
  private readonly character: RAPIER.KinematicCharacterController;
  private readonly previous = new THREE.Vector3();
  private readonly current = new THREE.Vector3();
  private verticalSpeed = 0;
  private grounded = false;
  private disposed = false;

  constructor(world: RAPIER.World, spawn: THREE.Vector3Like) {
    this.world = world;
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x, spawn.y, spawn.z),
    );
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.capsule(PLAYER_HALF_HEIGHT, PLAYER_RADIUS),
      this.body,
    );
    this.character = world.createCharacterController(SKIN_WIDTH);
    this.character.setUp({ x: 0, y: 1, z: 0 });
    this.character.setMaxSlopeClimbAngle(MAX_SLOPE_CLIMB);
    this.character.setMinSlopeSlideAngle(MIN_SLOPE_SLIDE);
    this.character.enableSnapToGround(SNAP_TO_GROUND);
    this.character.enableAutostep(AUTOSTEP_HEIGHT, AUTOSTEP_MIN_WIDTH, false);

    this.previous.set(spawn.x, spawn.y, spawn.z);
    this.current.copy(this.previous);
  }

  get isGrounded(): boolean {
    return this.grounded;
  }

  /** Current simulation position (the capsule centre). Not interpolated. */
  get position(): THREE.Vector3 {
    return this.current.clone();
  }

  /** One fixed step: horizontal intent plus gravity, resolved against the world. */
  fixedUpdate(velocity: PlanarVelocity, dt: number): void {
    this.assertAlive();
    if (this.grounded && this.verticalSpeed < 0) {
      this.verticalSpeed = 0;
    } else {
      this.verticalSpeed = Math.max(this.verticalSpeed - GRAVITY * dt, -TERMINAL_FALL_SPEED);
    }

    this.character.computeColliderMovement(this.collider, {
      x: velocity.x * dt,
      y: this.verticalSpeed * dt,
      z: velocity.z * dt,
    });
    const moved = this.character.computedMovement();
    this.grounded = this.character.computedGrounded();

    const translation = this.body.translation();
    this.previous.copy(this.current);
    this.current.set(translation.x + moved.x, translation.y + moved.y, translation.z + moved.z);
    this.body.setNextKinematicTranslation(this.current);
  }

  /** Blends the last two simulation positions for display. `alpha` is 0–1 between fixed steps. */
  interpolate(alpha: number, out: THREE.Vector3): THREE.Vector3 {
    return out.lerpVectors(this.previous, this.current, alpha);
  }

  /** Moves the player to a saved position at once, with no interpolation trail or leftover speed. */
  teleport(position: THREE.Vector3Like): void {
    this.assertAlive();
    this.verticalSpeed = 0;
    this.grounded = false;
    this.previous.set(position.x, position.y, position.z);
    this.current.copy(this.previous);
    this.body.setTranslation(position, true);
    this.body.setNextKinematicTranslation(this.current);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.world.removeCharacterController(this.character);
    this.world.removeRigidBody(this.body);
  }

  private assertAlive(): void {
    if (this.disposed) throw new Error('PlayerController used after dispose');
  }
}
