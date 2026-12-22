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

/**
 * Fraction (0..1) of the face the camera can really see. Samples both eyes and the mouth: a sample is
 * lost when it points away from the camera or when an arm or prop stands in front of it.
 */
const FACE_SAMPLES = [
  [-0.32, 0.1],
  [0.32, 0.1],
  [-0.32, 0.02],
  [0.32, 0.02],
  [0, -0.2],
  [-0.18, -0.2],
  [0.18, -0.2],
];

export function measureFaceVisibility(face, root, camera) {
  if (!face) return null;
  root.updateWorldMatrix(true, true);
  camera.updateMatrixWorld();
  const eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
  const blockers = [];
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    for (let p = obj; p; p = p.parent) if (p.userData?.isHead) return;
    blockers.push(obj);
  });
  const ray = new THREE.Raycaster();
  let seen = 0;
  for (const [angle, y] of FACE_SAMPLES) {
    const normal = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const point = face.localToWorld(normal.clone().multiplyScalar(0.6).setY(y));
    normal.transformDirection(face.matrixWorld);
    const toPoint = point.clone().sub(eye);
    const distance = toPoint.length();
    toPoint.normalize();
    if (normal.dot(toPoint) > -0.12) continue;
    ray.set(eye, toPoint);
    ray.far = distance - 0.02;
    if (ray.intersectObjects(blockers, false).length === 0) seen++;
  }
  return seen / FACE_SAMPLES.length;
}
