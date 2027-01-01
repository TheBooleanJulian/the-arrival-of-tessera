import * as THREE from 'three';

function isMesh(object: THREE.Object3D): object is THREE.Mesh {
  return object instanceof THREE.Mesh;
}

function disposeMaterial(material: THREE.Material): void {
  for (const value of Object.values(material) as unknown[]) {
    if (value instanceof THREE.Texture) value.dispose();
  }
  material.dispose();
}

/**
 * Removes an object from its parent and frees its GPU resources. Scenes call this on unload, so
 * repeated district or scene transitions do not leak geometry, materials or textures.
 */
export function disposeObject(object: THREE.Object3D): void {
  object.removeFromParent();
  object.traverse((child: THREE.Object3D) => {
    if (!isMesh(child)) return;
    child.geometry.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) disposeMaterial(material);
  });
}
