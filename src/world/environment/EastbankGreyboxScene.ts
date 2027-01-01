import * as THREE from 'three';
import type { InputState } from '@/engine/input/InputManager';
import { disposeObject } from '@/engine/renderer/disposeObject';
import type { SceneContext, SceneDebugInfo, SceneModule } from '@/engine/scene/SceneManager';
import { OrbitCamera } from '@/gameplay/camera/OrbitCamera';
import { moveAxesFromActions, planarVelocity } from '@/gameplay/player/playerMovement';
import {
  PLAYER_HALF_HEIGHT,
  PLAYER_RADIUS,
  PlayerController,
} from '@/gameplay/player/PlayerController';
import { DEG_PER_RAD } from '@/shared/math';
import {
  ChunkSceneAssembler,
  type ChunkAssetDefinition,
} from '@/world/streaming/ChunkSceneAssembler';
import { ChunkStreamer } from '@/world/streaming/ChunkStreamer';
import type { WorldChunk } from '@/data/schemas/worldSpace';

const PIVOT_OFFSET = new THREE.Vector3(0, 0.72, 0);
const KEY_LOOK_PIXELS_PER_SECOND = 600;
const INTERACTION_RANGE = 3.2;

export interface EastbankSceneOptions {
  onPrompt: (prompt: string | null) => void;
  onDialogue: (message: string | null) => void;
  onPhoto: (subjectId: string, observation: string) => Promise<boolean>;
  spawn: readonly [number, number, number];
}

/** Playable primitive-only Eastbank blockout. No authored meshes or textures are required. */
export class EastbankGreyboxScene implements SceneModule {
  readonly id = 'eastbank-greybox';
  private context: SceneContext | null = null;
  private player: PlayerController | null = null;
  private playerMesh: THREE.Mesh | null = null;
  private readonly camera = new OrbitCamera();
  private readonly focus = new THREE.Vector3();
  private readonly pivot = new THREE.Vector3();
  private streamer: ChunkStreamer | null = null;
  private readonly objects: THREE.Object3D[] = [];
  private interactWasDown = false;
  private residentRequestMade = false;
  private readonly targets = [
    {
      id: 'eastbank-old-shopfront',
      label: 'Photograph the old shopfront',
      position: new THREE.Vector3(-8, 0, -10.5),
      observation: 'The old shopfront and its layered repairs.',
    },
    {
      id: 'eastbank-block-courtyard',
      label: 'Photograph the shared courtyard',
      position: new THREE.Vector3(7, 0, -3),
      observation: 'The shared courtyard and its everyday gathering space.',
    },
  ];
  private prompt: string | null = null;

  constructor(private readonly options: EastbankSceneOptions) {}

  async load(context: SceneContext, signal: AbortSignal): Promise<void> {
    this.context = context;
    context.scene.background = new THREE.Color(0xb7c2c4);
    const ambient = new THREE.HemisphereLight(0xeaf1f0, 0x646a68, 1.45);
    const sun = new THREE.DirectionalLight(0xfff4dc, 2.0);
    sun.position.set(-12, 22, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    context.scene.add(ambient, sun);
    this.objects.push(ambient, sun);

    const chunk: WorldChunk = {
      id: 'eastbank-greybox-block',
      districtId: 'eastbank',
      label: 'Eastbank residential courtyard and shops',
      origin: [0, 0, 0],
      bounds: [72, 24, 72],
      assetKeys: ['eastbank-ground', 'eastbank-blocks', 'eastbank-shopfront', 'eastbank-courtyard'],
      neighbours: [],
    };
    const assembler = new ChunkSceneAssembler(context, (key) =>
      Promise.resolve(createGreyboxAsset(key)),
    );
    this.streamer = new ChunkStreamer([chunk], (entry, loadSignal) =>
      assembler.load(entry, loadSignal),
    );
    await this.streamer.setActive([chunk.id]);
    if (signal.aborted) {
      this.unload();
      return;
    }

    const spawn = new THREE.Vector3(...this.options.spawn);
    this.player = new PlayerController(context.physics.world, spawn);
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(PLAYER_RADIUS, PLAYER_HALF_HEIGHT * 2, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0x00a9bd, roughness: 0.8 }),
    );
    body.castShadow = true;
    context.scene.add(body);
    this.playerMesh = body;
    this.objects.push(body);

    const resident = makeResident();
    resident.position.set(1.5, 0, -8);
    context.scene.add(resident);
    this.objects.push(resident);
    this.focus.copy(spawn);
  }

  fixedUpdate(dt: number, input: InputState): void {
    if (!this.player || !this.context) return;
    const keyX = (input.held.has('lookRight') ? 1 : 0) - (input.held.has('lookLeft') ? 1 : 0);
    const keyY = (input.held.has('lookDown') ? 1 : 0) - (input.held.has('lookUp') ? 1 : 0);
    this.camera.applyInput(
      {
        x: input.look.x + keyX * KEY_LOOK_PIXELS_PER_SECOND * dt,
        y: input.look.y + keyY * KEY_LOOK_PIXELS_PER_SECOND * dt,
      },
      input.zoom,
    );
    const velocity = planarVelocity(
      moveAxesFromActions(input.held),
      this.camera.yawRadians,
      input.held.has('sprint'),
    );
    this.player.fixedUpdate(velocity, dt);

    const interactDown = input.held.has('interact');
    if (interactDown && !this.interactWasDown) this.interact();
    this.interactWasDown = interactDown;
    this.updatePrompt();
  }

  frameUpdate(alpha: number): void {
    if (!this.player || !this.playerMesh || !this.context) return;
    this.player.interpolate(alpha, this.focus);
    this.playerMesh.position.copy(this.focus);
    this.pivot.copy(this.focus).add(PIVOT_OFFSET);
    this.camera.place(this.context.camera, this.pivot);
  }

  debugInfo(): SceneDebugInfo {
    const p = this.player?.position ?? null;
    return {
      playerPosition: p ? { x: p.x, y: p.y, z: p.z } : null,
      grounded: this.player?.isGrounded ?? null,
      cameraYawDeg: this.camera.yawRadians * DEG_PER_RAD,
      cameraPitchDeg: this.camera.pitchRadians * DEG_PER_RAD,
      cameraDistance: this.camera.distanceMetres,
    };
  }

  unload(): void {
    this.options.onPrompt(null);
    this.options.onDialogue(null);
    this.streamer?.unloadAll();
    this.streamer = null;
    this.player?.dispose();
    this.player = null;
    for (const object of this.objects) disposeObject(object);
    this.objects.length = 0;
    this.playerMesh = null;
    this.context = null;
  }

  private interact(): void {
    if (!this.player || !this.context) return;
    const position = this.player.position;
    const residentPosition = new THREE.Vector3(1.5, 0, -8);
    if (position.distanceTo(residentPosition) <= INTERACTION_RANGE) {
      if (!this.residentRequestMade) {
        this.residentRequestMade = true;
        this.options.onDialogue(
          'Resident: They are changing the block frontage soon. Could you photograph the old shopfront and the shared courtyard before the work begins?',
        );
        this.context.events.emit('narrative.mission-event', {
          event: { type: 'interact', targetId: 'eastbank-resident' },
        });
        return;
      }
      const allPhotosNearby = this.targets.every((target) => this.captured.has(target.id));
      if (allPhotosNearby) {
        this.context.events.emit('narrative.mission-event', {
          event: { type: 'return', targetId: 'eastbank-resident' },
        });
        this.options.onDialogue(
          'Resident: Thank you. These places matter because people have made a life around them. I will keep these photographs with the neighbourhood records.',
        );
      } else {
        this.options.onDialogue(
          'Resident: Please capture both the old shopfront and the shared courtyard, then come back to me.',
        );
      }
      return;
    }

    const target = this.targets.find(
      (entry) => position.distanceTo(entry.position) <= INTERACTION_RANGE,
    );
    if (target && !this.captured.has(target.id)) {
      void this.options.onPhoto(target.id, target.observation).then((stored) => {
        if (stored) this.captured.add(target.id);
        this.updatePrompt();
      });
    }
  }

  private readonly captured = new Set<string>();

  private updatePrompt(): void {
    if (!this.player) return;
    const position = this.player.position;
    const residentPosition = new THREE.Vector3(1.5, 0, -8);
    let next: string | null = null;
    if (position.distanceTo(residentPosition) <= INTERACTION_RANGE) {
      next = this.residentRequestMade
        ? 'Press E to return the photographs'
        : 'Press E to speak with the resident';
    } else {
      const target = this.targets.find(
        (entry) =>
          position.distanceTo(entry.position) <= INTERACTION_RANGE && !this.captured.has(entry.id),
      );
      if (target)
        next =
          'Press E to photograph: ' +
          (target.id === 'eastbank-old-shopfront' ? 'old shopfront' : 'shared courtyard');
    }
    if (next !== this.prompt) {
      this.prompt = next;
      this.options.onPrompt(next);
    }
  }
}

function createGreyboxAsset(key: string): ChunkAssetDefinition {
  const root = new THREE.Group();
  const colliders: Array<{
    center: [number, number, number];
    halfExtents: [number, number, number];
  }> = [];
  const addBox = (
    name: string,
    position: [number, number, number],
    size: [number, number, number],
    color: number,
    solid = true,
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(...size),
      new THREE.MeshStandardMaterial({ color, roughness: 0.94 }),
    );
    mesh.name = name;
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    if (solid)
      colliders.push({ center: position, halfExtents: [size[0] / 2, size[1] / 2, size[2] / 2] });
  };
  if (key === 'eastbank-ground') {
    addBox('walkable-ground', [0, -0.5, 0], [54, 1, 54], 0x858b88);
    addBox('road', [0, -0.43, 17], [54, 0.12, 7], 0x555b5d, false);
    addBox('footpath', [0, -0.35, 11], [54, 0.12, 4], 0xb0aaa0, false);
  } else if (key === 'eastbank-blocks') {
    addBox('residential-block-west', [-17, 5, -2], [10, 10, 24], 0xb8b5aa);
    addBox('residential-block-east', [17, 6, -2], [10, 12, 24], 0xaeb8b7);
    addBox('elevated-block-link', [0, 12, -12], [26, 4, 5], 0xc2beb3);
    addBox('stair-core', [-9, 3, 10], [4, 6, 5], 0x999f9c);
    addBox('shop-row', [-8, 2.1, -14], [15, 4.2, 5], 0x9a9d96);
    addBox('shop-awning', [-8, 4.5, -10.9], [15, 0.35, 1.2], 0x6f8583, false);
  } else if (key === 'eastbank-shopfront') {
    addBox('old-shop-sign', [-8, 3.5, -10.8], [6, 1.1, 0.25], 0x4f7777, false);
    addBox('shop-door', [-8, 1.1, -11], [1.2, 2.2, 0.2], 0x3e4b4a, false);
    addBox('shop-window', [-11, 1.5, -11], [2.2, 1.7, 0.15], 0x9db9b6, false);
  } else if (key === 'eastbank-courtyard') {
    addBox('courtyard-plaza', [7, -0.34, -3], [14, 0.12, 13], 0xa8a69d, false);
    addBox('courtyard-wall-north', [7, 0.6, -9.5], [14, 1.2, 0.45], 0x8d928c);
    addBox('courtyard-wall-east', [14, 0.6, -3], [0.45, 1.2, 13], 0x8d928c);
    for (const [x, z] of [
      [3, -2],
      [10, -5],
      [5, 1],
    ] as const) {
      addBox('tree-trunk', [x, 1.1, z], [0.45, 2.2, 0.45], 0x6d6559, false);
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(1.35, 7, 5),
        new THREE.MeshStandardMaterial({ color: 0x849889, flatShading: true }),
      );
      crown.position.set(x, 3.1, z);
      root.add(crown);
    }
    addBox('bench-seat', [9, 0.55, 0], [2.5, 0.2, 0.55], 0x777b76);
  } else {
    addBox('interaction-marker', [0, 0.6, 0], [1, 1.2, 1], 0x00a9bd, false);
  }
  return { createObject: () => root, colliders };
}

function makeResident(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.75, 5, 8),
    new THREE.MeshStandardMaterial({ color: 0xd1b58b, roughness: 0.9 }),
  );
  body.position.y = 0.72;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xc9a47f, flatShading: true }),
  );
  head.position.y = 1.48;
  group.add(body, head);
  return group;
}
