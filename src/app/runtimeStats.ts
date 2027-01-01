import type { SceneDebugInfo } from '@/engine/scene/SceneManager';

/** A throttled snapshot for the dev HUD. React reads this, never the per-frame engine state. */
export interface RuntimeStats extends SceneDebugInfo {
  sceneId: string;
  fps: number;
  frameMs: number;
  fixedStepsPerSecond: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
}
