import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { InputState } from '@/engine/input/InputManager';
import { disposeObject } from '@/engine/renderer/disposeObject';
import type { SceneContext, SceneModule } from '@/engine/scene/SceneManager';
import type { DistrictWorld } from '@/data/schemas/worldSpace';

/** Primitive visual target for layout review; this is not final district art. */
export class DistrictBlockoutScene implements SceneModule {
  readonly id: string;
  private context: SceneContext | null = null;
  private objects: THREE.Object3D[] = [];
  private bodies: RAPIER.RigidBody[] = [];
  private previousBackground: THREE.Scene['background'] = null;

  constructor(private readonly district: DistrictWorld) {
    this.id = 'district-' + district.id + '-blockout';
  }

  load(context: SceneContext, signal: AbortSignal): Promise<void> {
    this.context = context;
    this.previousBackground = context.scene.background;
    context.scene.background = new THREE.Color(0x9aa9b2);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 150),
      new THREE.MeshStandardMaterial({ color: 0x6e7778, roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    context.scene.add(ground);
    this.objects.push(ground);
    this.addCollider(context, [0, -0.5, 0], [75, 0.5, 75]);

    const palettes = {
      residential: [0x9b9b91, 0xc2b9a6],
      commercial: [0x657782, 0x9daeb5],
      industrial: [0x77736b, 0xa18a69],
      research: [0x82999b, 0xb5c3c0],
      waterfront: [0x9a8d7c, 0x6f898b],
    };
    const palette = palettes[this.district.visualKit];
    const layout = [
      [-18, -14, 9, 22],
      [-5, -17, 12, 16],
      [12, -12, 10, 25],
      [-17, 13, 11, 17],
      [2, 14, 13, 20],
      [20, 12, 8, 14],
    ] as const;
    layout.forEach(([x, z, width, height], index) => {
      if (signal.aborted) return;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, 10 + (index % 2) * 4),
        new THREE.MeshStandardMaterial({ color: palette[index % palette.length], roughness: 0.82 }),
      );
      mesh.position.set(x, height / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      context.scene.add(mesh);
      this.objects.push(mesh);
      this.addCollider(
        context,
        [x, height / 2, z],
        [width / 2, height / 2, (10 + (index % 2) * 4) / 2],
      );
    });
    if (signal.aborted) this.unload();
    return Promise.resolve();
  }

  fixedUpdate(_dt: number, _input: InputState): void {}
  frameUpdate(_alpha: number): void {}

  unload(): void {
    if (this.context) {
      for (const body of this.bodies) this.context.physics.world.removeRigidBody(body);
      this.context.scene.background = this.previousBackground;
    }
    this.bodies = [];
    for (const object of this.objects) disposeObject(object);
    this.objects = [];
    this.context = null;
    this.previousBackground = null;
  }

  private addCollider(
    context: SceneContext,
    position: [number, number, number],
    halfExtents: [number, number, number],
  ): void {
    const body = context.physics.world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(...position),
    );
    context.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(...halfExtents), body);
    this.bodies.push(body);
  }
}
