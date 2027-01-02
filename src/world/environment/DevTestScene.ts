import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { InputState } from '@/engine/input/InputManager';
import { disposeObject } from '@/engine/renderer/disposeObject';
import type { SceneContext, SceneDebugInfo, SceneModule } from '@/engine/scene/SceneManager';
import { OrbitCamera } from '@/gameplay/camera/OrbitCamera';
import type { Interactable, Vec3 } from '@/gameplay/interaction/interactables';
import {
  PLAYER_CENTER_HEIGHT,
  PLAYER_HALF_HEIGHT,
  PLAYER_RADIUS,
  PlayerController,
} from '@/gameplay/player/PlayerController';
import { moveAxesFromActions, planarVelocity } from '@/gameplay/player/playerMovement';
import { DEG_PER_RAD } from '@/shared/math';

/**
 * Technical test environment, NOT the Eastbank slice. Ground, obstacles, a low step and a wall, so
 * movement, camera and collision can be checked. Colours are neutral development placeholders, not
 * brand or final art colours.
 */

interface BoxSpec {
  position: [number, number, number];
  size: [number, number, number];
  color: number;
}

const GROUND: BoxSpec = { position: [0, -0.5, 0], size: [100, 1, 100], color: 0x232834 };

const OBSTACLES: readonly BoxSpec[] = [
  { position: [3, 0.5, -4], size: [1, 1, 1], color: 0x4a505e },
  { position: [-2, 0.1, -2], size: [2, 0.2, 2], color: 0x3b4150 },
  { position: [0, 1.5, -7], size: [6, 3, 0.5], color: 0x2f3542 },
];

/** Placeholder start point in the test scene. Matches DEVELOPMENT_START.position in newGame.ts. */
export const TEST_SCENE_SPAWN: readonly [number, number, number] = [0, PLAYER_CENTER_HEIGHT, 4];

/**
 * Placeholder interactables for the test scene: a stand-in character to talk to and an instrument
 * to photograph. The guide is within reach of the spawn point; the instrument is straight ahead in
 * the camera's starting view. Neither is story content.
 */
export const TEST_SCENE_INTERACTABLES: readonly Interactable[] = [
  {
    id: 'dev-guide-npc',
    kind: 'dialogue',
    targetId: 'dev-guide',
    position: [-1.2, PLAYER_CENTER_HEIGHT, 2.4],
    radius: 2.6,
    label: 'the guide',
  },
  {
    id: 'dev-instrument',
    kind: 'evidence',
    targetId: 'dev-instrument-reading',
    position: [0.6, 0.5, 1.6],
    radius: 2.6,
    label: 'the instrument',
  },
];

const SPAWN = new THREE.Vector3(...TEST_SCENE_SPAWN);
/** Arrow-key look rate, in the same pixel units as mouse drag. */
const KEY_LOOK_PIXELS_PER_SECOND = 600;
const PIVOT_OFFSET = new THREE.Vector3(0, 0.7, 0);
const BACKGROUND_COLOUR = 0x0b0e1a;

export class DevTestScene implements SceneModule {
  readonly id = 'dev-test-scene';
  readonly interactables: readonly Interactable[] = TEST_SCENE_INTERACTABLES;
  private context: SceneContext | null = null;
  private player: PlayerController | null = null;
  private readonly camera = new OrbitCamera();
  private readonly focus = new THREE.Vector3();
  private readonly pivot = new THREE.Vector3();
  private objects: THREE.Object3D[] = [];
  private bodies: RAPIER.RigidBody[] = [];
  private playerMesh: THREE.Mesh | null = null;

  load(context: SceneContext, signal: AbortSignal): Promise<void> {
    this.context = context;
    const { scene, physics } = context;
    scene.background = new THREE.Color(BACKGROUND_COLOUR);

    const hemisphere = new THREE.HemisphereLight(0xdfe7ff, 0x1a1e27, 1.2);
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(6, 12, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    this.objects.push(hemisphere, sun);
    scene.add(hemisphere, sun);

    for (const box of [GROUND, ...OBSTACLES]) {
      const mesh = addBox(scene, box);
      this.objects.push(mesh);
      const body = physics.world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(...box.position),
      );
      physics.world.createCollider(
        RAPIER.ColliderDesc.cuboid(box.size[0] / 2, box.size[1] / 2, box.size[2] / 2),
        body,
      );
      this.bodies.push(body);
    }

    // Stand-in props for the placeholder interactables. Static visuals only: they have no collider.
    const guide = TEST_SCENE_INTERACTABLES[0];
    const instrument = TEST_SCENE_INTERACTABLES[1];
    if (guide) {
      const guideMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.3, 1.0, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x6f7fd8, roughness: 0.7 }),
      );
      guideMesh.position.set(guide.position[0], 0.8, guide.position[2]);
      guideMesh.castShadow = true;
      scene.add(guideMesh);
      this.objects.push(guideMesh);
    }
    if (instrument) {
      const instrumentMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 1.0, 0.5),
        new THREE.MeshStandardMaterial({ color: 0xd8b46f, roughness: 0.55 }),
      );
      instrumentMesh.position.set(instrument.position[0], 0.5, instrument.position[2]);
      instrumentMesh.castShadow = true;
      scene.add(instrumentMesh);
      this.objects.push(instrumentMesh);
    }

    if (signal.aborted) {
      this.unload();
      return Promise.resolve();
    }

    this.player = new PlayerController(physics.world, SPAWN);
    const capsule = new THREE.CapsuleGeometry(PLAYER_RADIUS, PLAYER_HALF_HEIGHT * 2, 8, 16);
    const material = new THREE.MeshStandardMaterial({ color: 0x8a93a8, roughness: 0.6 });
    this.playerMesh = new THREE.Mesh(capsule, material);
    this.playerMesh.castShadow = true;
    scene.add(this.playerMesh);
    this.objects.push(this.playerMesh);
    this.focus.copy(SPAWN);
    return Promise.resolve();
  }

  /** Puts the player at a saved or start position. Does nothing before the scene has loaded. */
  setPlayerPosition(position: Vec3): void {
    if (!this.player) return;
    this.player.teleport({ x: position[0], y: position[1], z: position[2] });
    this.focus.set(position[0], position[1], position[2]);
  }

  fixedUpdate(dt: number, input: InputState): void {
    if (!this.player) return;
    const keyX = (input.held.has('lookRight') ? 1 : 0) - (input.held.has('lookLeft') ? 1 : 0);
    const keyY = (input.held.has('lookDown') ? 1 : 0) - (input.held.has('lookUp') ? 1 : 0);
    this.camera.applyInput(
      {
        x: input.look.x + keyX * KEY_LOOK_PIXELS_PER_SECOND * dt,
        y: input.look.y + keyY * KEY_LOOK_PIXELS_PER_SECOND * dt,
      },
      input.zoom,
    );
    const axes = moveAxesFromActions(input.held);
    const velocity = planarVelocity(axes, this.camera.yawRadians, input.held.has('sprint'));
    this.player.fixedUpdate(velocity, dt);
  }

  frameUpdate(alpha: number): void {
    if (!this.player || !this.playerMesh || !this.context) return;
    this.player.interpolate(alpha, this.focus);
    this.playerMesh.position.copy(this.focus);
    this.pivot.copy(this.focus).add(PIVOT_OFFSET);
    this.camera.place(this.context.camera, this.pivot);
  }

  debugInfo(): SceneDebugInfo {
    const position = this.player?.position ?? null;
    return {
      playerPosition: position ? { x: position.x, y: position.y, z: position.z } : null,
      grounded: this.player?.isGrounded ?? null,
      cameraYawDeg: this.camera.yawRadians * DEG_PER_RAD,
      cameraPitchDeg: this.camera.pitchRadians * DEG_PER_RAD,
      cameraDistance: this.camera.distanceMetres,
    };
  }

  unload(): void {
    this.player?.dispose();
    this.player = null;
    if (this.context) {
      for (const body of this.bodies) {
        this.context.physics.world.removeRigidBody(body);
      }
    }
    this.bodies = [];
    for (const object of this.objects) {
      disposeObject(object);
    }
    this.objects = [];
    this.playerMesh = null;
    this.context = null;
  }
}

function addBox(scene: THREE.Scene, spec: BoxSpec): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...spec.size),
    new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.85 }),
  );
  mesh.position.set(...spec.position);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}
