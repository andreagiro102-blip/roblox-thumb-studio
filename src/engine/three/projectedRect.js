/** Rectangle, in box pixels, covered by an object seen through `camera` in a width x height viewport. */
import * as THREE from 'three';

export function measureProjectedRect(root, camera, width, height) {
  root.updateWorldMatrix(true, true);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  const v = new THREE.Vector3();
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  root.traverse((obj) => {
    const pos = obj.isMesh && obj.visible && obj.geometry?.attributes?.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (0.5 - v.y * 0.5) * height;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  });
  return right > left && bottom > top ? { left, top, right, bottom } : null;
}
