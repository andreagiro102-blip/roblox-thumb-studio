import { createContext, useContext } from 'react';
import { sceneWorld } from './three/stage.js';

/** The scene around a layer: 3D subjects take their light from its world, the world takes their shadows. */
export const StageContext = createContext(null);

export function useStageWorld() {
  const scene = useContext(StageContext);
  const world = sceneWorld(scene);
  const key = world ? JSON.stringify([world.world, world.seed, world.focus, world.palette, world.time]) : '';
  return { scene, world, key };
}
