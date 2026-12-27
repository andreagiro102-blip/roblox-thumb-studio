import * as THREE from 'three';

const FOV = 34;
const DISTANCE = 12.2;

/**
 * Camera of a character or creature layer. `lens` 0 is a flat portrait lens; towards 1 the camera steps close and
 * opens up, so what reaches towards the viewer grows. The body keeps its size.
 */
export function subjectCamera(layer, zoomDefault = 1) {
  const w = Math.max(64, Math.round(layer.width || 820));
  const h = Math.max(64, Math.round(layer.height || 980));
  const zoom = Math.max(0.5, Math.min(2.4, Number(layer.zoom ?? zoomDefault)));
  const lens = Math.max(0, Math.min(1, Number(layer.lens ?? 0)));
  const far = DISTANCE / zoom;
  const distance = far * (1 - lens * 0.52);
  const fov = (Math.atan((Math.tan((FOV * Math.PI) / 360) * far) / distance) * 360) / Math.PI;
  const camera = new THREE.PerspectiveCamera(fov, w / h, 0.1, 100);
  camera.position.set(0, 0.65 - lens * 1.1, distance);
  camera.lookAt(0, 0.38, 0);
  return camera;
}
