import * as THREE from 'three';
import { clamp, wrapAngle } from '@/shared/math';

export interface OrbitSettings {
  /** Radians of yaw per pixel of drag. */
  lookSensitivity: number;
  /** Metres of distance per wheel delta unit. */
  zoomSensitivity: number;
  minDistance: number;
  maxDistance: number;
  minPitch: number;
  maxPitch: number;
  defaultDistance: number;
  defaultPitch: number;
}

/** Placeholder camera tuning for the test scene. Final FOV and feel are open design decisions. */
export const DEFAULT_ORBIT_SETTINGS: OrbitSettings = {
  lookSensitivity: 0.005,
  zoomSensitivity: 0.002,
  minDistance: 2.5,
  maxDistance: 9,
  minPitch: -0.15,
  maxPitch: 1.2,
  defaultDistance: 4.5,
  defaultPitch: 0.35,
};

/**
 * Third-person orbit around a focus point. Camera yaw 0 sits on +Z looking toward -Z, matching
 * planarVelocity in playerMovement.ts. Dragging right turns the view to the right.
 */
export class OrbitCamera {
  private readonly settings: OrbitSettings;
  private yaw = 0;
  private pitch: number;
  private distance: number;

  constructor(settings: OrbitSettings = DEFAULT_ORBIT_SETTINGS) {
    this.settings = settings;
    this.pitch = settings.defaultPitch;
    this.distance = settings.defaultDistance;
  }

  get yawRadians(): number {
    return this.yaw;
  }

  get pitchRadians(): number {
    return this.pitch;
  }

  get distanceMetres(): number {
    return this.distance;
  }

  applyInput(look: { x: number; y: number }, zoom: number): void {
    const { lookSensitivity, zoomSensitivity } = this.settings;
    this.yaw = wrapAngle(this.yaw - look.x * lookSensitivity);
    // Dragging down raises the camera, so the view tilts down toward the player.
    this.pitch = clamp(
      this.pitch + look.y * lookSensitivity,
      this.settings.minPitch,
      this.settings.maxPitch,
    );
    this.distance = clamp(
      this.distance + zoom * zoomSensitivity,
      this.settings.minDistance,
      this.settings.maxDistance,
    );
  }

  /** Camera position relative to the focus point, in world space. */
  offset(out: THREE.Vector3): THREE.Vector3 {
    const horizontal = Math.cos(this.pitch) * this.distance;
    return out.set(
      Math.sin(this.yaw) * horizontal,
      Math.sin(this.pitch) * this.distance,
      Math.cos(this.yaw) * horizontal,
    );
  }

  /** Places the camera on the orbit around `pivot` and aims it at the pivot. */
  place(camera: THREE.PerspectiveCamera, pivot: THREE.Vector3): void {
    this.offset(camera.position).add(pivot);
    camera.lookAt(pivot);
  }
}
