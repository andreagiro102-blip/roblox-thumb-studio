/** Where a new generated world goes, and which side it must leave free. */

const SUBJECTS = ['rig3d', 'model3d', 'image'];
const isPhotoBackdrop = (l) => l.type === 'image' && l.objectFit === 'cover';

/** Side of the biggest subject already on the canvas; 'right' (the usual composition) when there is none. */
export function heroSide({ layers = [], width }) {
  const hero = layers
    .filter((l) => l.visible !== false && SUBJECTS.includes(l.type) && !isPhotoBackdrop(l))
    .sort((a, b) => b.width * b.height - a.width * a.height)[0];
  if (!hero) return 'right';
  const centre = (hero.x + hero.width / 2) / width;
  return centre < 0.42 ? 'left' : centre > 0.58 ? 'right' : 'center';
}

/** Layers with the world right above the backdrops already there, below everything else. */
export function insertBackdrop({ layers = [] }, world) {
  const last = layers.findLastIndex((l) => l.type === 'world3d' || isPhotoBackdrop(l));
  return [...layers.slice(0, last + 1), world, ...layers.slice(last + 1)];
}
