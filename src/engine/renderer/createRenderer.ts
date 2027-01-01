import * as THREE from 'three';

export interface RendererHandle {
  readonly renderer: THREE.WebGLRenderer;
  resize(width: number, height: number): void;
  dispose(): void;
}

/**
 * Creates the Three.js renderer on an existing canvas. The canvas belongs to React, so its CSS size
 * controls layout and `resize` only sets the drawing-buffer size.
 */
export function createRenderer(canvas: HTMLCanvasElement): RendererHandle {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    // Phase 1 phone-camera prototype captures the current canvas. Revisit with a render target in Phase 3A.
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  return {
    renderer,
    resize(width, height) {
      renderer.setSize(width, height, false);
    },
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
