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
  // A face can bring its own sample points (flat faces of the creatures); the default is the curved head
  const samples = face.userData.samples || FACE_SAMPLES.map(([angle, y]) => {
    const normal = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    return { point: normal.clone().multiplyScalar(0.6).setY(y), normal };
  });
  for (const sample of samples) {
    const point = face.localToWorld(sample.point.clone());
    const normal = sample.normal.clone().transformDirection(face.matrixWorld);
    const toPoint = point.clone().sub(eye);
    const distance = toPoint.length();
    toPoint.normalize();
    if (normal.dot(toPoint) > -0.12) continue;
    ray.set(eye, toPoint);
    ray.far = distance - 0.02;
    if (ray.intersectObjects(blockers, false).length === 0) seen++;
  }
  return seen / samples.length;
}

/** Turns a blade around its own length when only its edge would be seen. */
function showFlatSide(prop, camera) {
  const world = prop.getWorldQuaternion(new THREE.Quaternion());
  const axis = new THREE.Vector3(0, 0, 1).applyQuaternion(world);
  const flat = new THREE.Vector3(0, 1, 0).applyQuaternion(world);
  const toCamera = camera.getWorldPosition(new THREE.Vector3()).sub(prop.getWorldPosition(new THREE.Vector3())).normalize();
  const face = toCamera.addScaledVector(axis, -toCamera.dot(axis)).normalize();
  if (Math.abs(face.dot(flat)) > 0.75) return;
  // A little less than frontal, so that the edge still gives depth
  face.applyAxisAngle(axis, 0.35);
  const side = face.clone().cross(axis).normalize();
  const turned = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, axis.clone().cross(side).normalize(), axis));
  prop.quaternion.copy(turned.premultiply(prop.parent.getWorldQuaternion(new THREE.Quaternion()).invert()));
  prop.updateWorldMatrix(false, true);
}

/**
 * Keeps long props (sword) readable. The pose decides the angle; only when the blade crosses the head or
 * hair, or points so far into depth that it looks like a stub, it is raised outwards in the picture plane.
 */
const RAISED_ANGLES = [65, 50, 35, 20, 5, -15, -40];

export function clearHeadFromProps(root, camera) {
  let head = null;
  const props = [];
  root.traverse((obj) => {
    if (obj.userData?.isHead) head = obj;
    if (obj.userData?.longProp) props.push(obj);
  });
  if (!head || props.length === 0) return;
  root.updateWorldMatrix(true, true);
  camera.updateMatrixWorld();

  const project = (v) => {
    const q = v.clone().project(camera);
    return new THREE.Vector2(q.x * camera.aspect, q.y);
  };
  // Hair and hats count as head
  const sphere = new THREE.Box3().setFromObject(head).getBoundingSphere(new THREE.Sphere());
  const up = new THREE.Vector3(0, 1, 0).transformDirection(camera.matrixWorld);
  const centre = project(sphere.center);
  const radius = project(sphere.center.clone().addScaledVector(up, sphere.radius * 0.7)).distanceTo(centre);

  for (const prop of props) {
    const { tip } = prop.userData.longProp;
    const grip = prop.localToWorld(new THREE.Vector3(0, 0, 0.4));
    const length = prop.localToWorld(new THREE.Vector3(0, 0, tip)).distanceTo(grip);
    const flat = project(grip.clone().addScaledVector(up, length)).distanceTo(project(grip));
    const score = () => {
      const a = project(prop.localToWorld(new THREE.Vector3(0, 0, 0.4)));
      const b = project(prop.localToWorld(new THREE.Vector3(0, 0, tip)));
      const ab = b.clone().sub(a);
      const t = Math.max(0, Math.min(1, centre.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq())));
      // How far the tip leaves the layer frame: a cover rarely has room above it
      const outside = Math.max(0, b.y - 0.97) * 2 + Math.max(0, Math.abs(b.x) / camera.aspect - 1.1) * 0.8;
      return { gap: a.addScaledVector(ab, t).distanceTo(centre) / radius, visible: ab.length() / flat, outside };
    };
    const now = score();
    if (now.gap >= 0.9 && now.visible >= 0.5) {
      if (prop.userData.longProp.flat) showFlatSide(prop, camera);
      continue;
    }

    const outward = project(grip).x < centre.x ? -1 : 1;
    const parentInv = prop.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    let best = null;
    for (const deg of RAISED_ANGLES) {
      const a = (deg * Math.PI) / 180;
      // Blade axis = +Z, flat side = Y turned a little away from the camera so the edge still shows depth
      const axis = new THREE.Vector3(outward * Math.cos(a), Math.sin(a), 0.12).transformDirection(camera.matrixWorld);
      const face = new THREE.Vector3(outward * -0.35, 0.15, 1).transformDirection(camera.matrixWorld);
      const side = face.clone().cross(axis).normalize();
      const basis = new THREE.Matrix4().makeBasis(side, axis.clone().cross(side).normalize(), axis);
      prop.quaternion.setFromRotationMatrix(basis).premultiply(parentInv);
      prop.updateWorldMatrix(false, true);
      const { gap, outside } = score();
      // A lowered blade looks limp: only as a last resort
      const cost = Math.max(0, 1 - gap) * 3 + outside + (deg < 0 ? 0.25 : 0);
      if (!best || cost < best.cost - 0.02) best = { cost, quaternion: prop.quaternion.clone() };
    }
    prop.quaternion.copy(best.quaternion);
    prop.updateWorldMatrix(false, true);
  }
}

/** Each held object as the 2D segment along its longest side: enough to tell whether a label sits on it. */
export function measureHandProps(root, camera, width, height) {
  const lines = [];
  const inverse = new THREE.Matrix4();
  const toAnchor = new THREE.Matrix4();
  const bounds = new THREE.Box3();
  const part = new THREE.Box3();
  root.updateWorldMatrix(true, true);
  root.traverse((anchor) => {
    if (!anchor.userData?.isHandProp) return;
    // The prop is tilted inside the hand: measure it in its own axes, or a diagonal sword looks square
    const frame = anchor.children.length === 1 ? anchor.children[0] : anchor;
    inverse.copy(frame.matrixWorld).invert();
    bounds.makeEmpty();
    anchor.traverse((obj) => {
      if (!obj.isMesh || !obj.visible) return;
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      bounds.union(part.copy(obj.geometry.boundingBox).applyMatrix4(toAnchor.multiplyMatrices(inverse, obj.matrixWorld)));
    });
    if (bounds.isEmpty()) return;
    const size = bounds.getSize(new THREE.Vector3());
    const axis = size.x >= size.y && size.x >= size.z ? 'x' : size.y >= size.z ? 'y' : 'z';
    const ends = ['min', 'max'].map((side) => {
      const v = bounds.getCenter(new THREE.Vector3());
      v[axis] = bounds[side][axis];
      v.applyMatrix4(frame.matrixWorld).project(camera);
      return { x: (v.x * 0.5 + 0.5) * width, y: (0.5 - v.y * 0.5) * height };
    });
    lines.push(ends);
  });
  return lines;
}
