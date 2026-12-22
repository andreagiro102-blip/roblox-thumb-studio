import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { bleedCssStyle, bleedDrawRect, bloomReach, computeBleed, NO_BLEED, setCanvasBleed } from '../../shared/layerBleed.js';
import { measureProjectedRect } from './three/projectedRect.js';
import { disposeSceneGraph, webglStudio } from './three/WebGLStudioRenderer.js';

function fitObjectToStudio(object, targetSize = 3.1) {
  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetSize / maxDim;
  object.scale.multiplyScalar(scale);
  object.position.sub(center.multiplyScalar(scale));
}

function createFallbackMaterial(color = '#cbd5e1', metalness = 0.25) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness: Math.max(0, Math.min(1, Number(metalness) || 0.25)),
    roughness: 0.26,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
  });
}

/**
 * Renders user-imported or agent-loaded external 3D models (.GLB / .GLTF / .OBJ)
 * exported from Roblox Studio or Blender with 4-point HDR studio lighting & transparent background.
 */
export function ThreePropLayer({ layer }) {
  const canvasRef = useRef(null);
  const [loadErr, setLoadErr] = useState('');
  const [bleed, setBleed] = useState(NO_BLEED);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !layer?.modelUrl) return;
    setLoadErr('');

    const w = Math.max(64, Math.round(layer.width || 560));
    const h = Math.max(64, Math.round(layer.height || 560));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    const zoom = Math.max(0.45, Math.min(2.4, Number(layer.zoom ?? 1.05)));
    camera.position.set(0, 0.35, 6.2 / zoom);
    camera.lookAt(0, 0, 0);

    // 4-Point Studio Lighting with Soft Shadows
    scene.add(new THREE.HemisphereLight('#f8fafc', '#1a2234', 0.9));

    const key = new THREE.DirectionalLight('#fff8ed', 2.7);
    key.position.set(4.8, 7.2, 6.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 26;
    const d = 3.2;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0012;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const fill = new THREE.DirectionalLight('#c7d9f8', 0.85);
    fill.position.set(-4.5, -1.5, 4.0);
    scene.add(fill);

    const rim1 = new THREE.PointLight(layer.rimLightColor || layer.primaryColor || '#38e8ff', 58, 22, 1.32);
    rim1.position.set(-4.4, 2.8, -2.8);
    scene.add(rim1);

    const rim2 = new THREE.PointLight(layer.accentColor || '#facc15', 44, 22, 1.32);
    rim2.position.set(4.6, -1.2, -2.2);
    scene.add(rim2);

    const root = new THREE.Group();
    root.rotation.set(
      Number(layer.pitch ?? 0.2),
      Number(layer.yaw ?? 0.45),
      Number(layer.roll ?? 0)
    );
    scene.add(root);

    let disposed = false;
    const renderAndCleanup = () => {
      if (disposed) return;
      // A zoomed model and its light halo may exceed the layer box: grow the canvas, not the model
      const bloomStrength = Number(layer.bloomStrength ?? 0.45);
      const bloomScale = Math.min(1, h / 560);
      const nextBleed = computeBleed(measureProjectedRect(root, camera, w, h), w, h, bloomReach(bloomStrength, bloomScale) + 2);
      const full = bleedDrawRect(nextBleed, w, h);
      camera.setViewOffset(w, h, full.x, full.y, full.width, full.height);
      webglStudio.renderSubjectToCanvas(canvas, scene, camera, {
        width: full.width,
        height: full.height,
        maxDim: 1600,
        exposure: Number(layer.exposure ?? 1.3),
        bloomStrength,
        bloomScale,
        envMode: 'studio',
        envIntensity: 0.92,
      });
      disposeSceneGraph(scene);
      setCanvasBleed(canvas, nextBleed);
      setBleed(nextBleed);
    };

    const fmt = (layer.modelFormat || (layer.modelUrl.toLowerCase().endsWith('.obj') ? 'obj' : 'glb')).toLowerCase();

    if (fmt === 'obj') {
      const loader = new OBJLoader();
      loader.load(
        layer.modelUrl,
        (obj) => {
          if (disposed) return;
          const fallbackMat = createFallbackMaterial(layer.primaryColor || '#cbd5e1', layer.metalness ?? 0.25);
          obj.traverse((child) => {
            if (child.isMesh && !child.material) child.material = fallbackMat;
          });
          fitObjectToStudio(obj, 3.1);
          root.add(obj);
          renderAndCleanup();
        },
        undefined,
        () => {
          if (!disposed) setLoadErr('Errore caricamento modello .OBJ');
        }
      );
    } else {
      const loader = new GLTFLoader();
      loader.load(
        layer.modelUrl,
        (gltf) => {
          if (disposed) return;
          const obj = gltf.scene || gltf.scenes?.[0];
          if (obj) {
            fitObjectToStudio(obj, 3.1);
            root.add(obj);
            renderAndCleanup();
          }
        },
        undefined,
        () => {
          if (!disposed) setLoadErr('Errore caricamento modello .GLB/.GLTF');
        }
      );
    }

    return () => {
      disposed = true;
    };
  }, [
    layer.width,
    layer.height,
    layer.primaryColor,
    layer.accentColor,
    layer.yaw,
    layer.pitch,
    layer.roll,
    layer.zoom,
    layer.metalness,
    layer.exposure,
    layer.bloomStrength,
    layer.rimLightColor,
    layer.modelUrl,
    layer.modelFormat,
  ]);

  const filters = [];
  if (layer.rimLightColor && layer.rimLightSize > 0) {
    filters.push(`drop-shadow(0 0 ${layer.rimLightSize}px ${layer.rimLightColor})`);
  }
  if (layer.shadow?.enabled) {
    filters.push(
      `drop-shadow(${layer.shadow.offsetX || 0}px ${layer.shadow.offsetY || 18}px ${
        layer.shadow.blur || 28
      }px ${layer.shadow.color || 'rgba(0,0,0,0.68)'})`
    );
  }

  if (!layer.modelUrl || loadErr) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          border: `2px dashed ${loadErr ? 'rgba(248,113,113,0.55)' : 'rgba(56,189,248,0.45)'}`,
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          color: loadErr ? '#fca5a5' : '#94a3b8',
          fontSize: 18,
          fontFamily: 'Inter, sans-serif',
          background: 'rgba(15,23,42,0.58)',
          padding: 18,
          textAlign: 'center',
        }}
      >
        <strong style={{ color: loadErr ? '#fca5a5' : '#e2e8f0' }}>
          {loadErr || 'Modello 3D (.GLB / .OBJ)'}
        </strong>
        {!loadErr && (
          <span style={{ fontSize: 13 }}>
            Trascina un file .GLB/.OBJ da Roblox Studio o Blender, oppure caricalo via MCP/CLI.
          </span>
        )}
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      data-layer-canvas="model3d"
      style={{
        ...bleedCssStyle(bleed, Math.max(64, Math.round(layer.width || 560)), Math.max(64, Math.round(layer.height || 560)), layer.flipX, layer.flipY),
        display: 'block',
        pointerEvents: 'none',
        filter: filters.length ? filters.join(' ') : undefined,
      }}
    />
  );
}
