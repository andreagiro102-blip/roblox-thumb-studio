import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toJpeg, toPng } from 'html-to-image';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  Copy,
  Cuboid,
  FlipHorizontal,
  Lock,
  Orbit,
  RotateCw,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Unlock,
  Upload,
  User,
} from 'lucide-react';
import { LayerRenderer } from '../engine/LayerRenderer';
import { StageContext } from '../engine/StageContext.js';
import { compositeSceneToDataUrl } from '../engine/CanvasCompositor';
import { buildLiveGradeCssFilter } from '../engine/ColorGradingEngine';
import { measureStageVisualBounds } from '../engine/VisualBoundsEngine';
import { resolveLayerVisualBounds } from '../engine/sceneSchema';

const HANDLES = [
  { id: 'nw', cursor: 'nwse-resize', x: 0, y: 0 },
  { id: 'n', cursor: 'ns-resize', x: 0.5, y: 0 },
  { id: 'ne', cursor: 'nesw-resize', x: 1, y: 0 },
  { id: 'e', cursor: 'ew-resize', x: 1, y: 0.5 },
  { id: 'se', cursor: 'nwse-resize', x: 1, y: 1 },
  { id: 's', cursor: 'ns-resize', x: 0.5, y: 1 },
  { id: 'sw', cursor: 'nesw-resize', x: 0, y: 1 },
  { id: 'w', cursor: 'ew-resize', x: 0, y: 0.5 },
];

const GUIDE_COLORS = ['#38bdf8', '#facc15', '#f472b6', '#4ade80', '#fb923c', '#c084fc'];

function buildColorGradeFilter(grade) {
  if (!grade) return undefined;
  const parts = [];
  const contrast = Number(grade.contrast ?? 1);
  const saturate = Number(grade.saturate ?? 1);
  const brightness = Number(grade.brightness ?? 1);
  const warmth = Number(grade.warmth ?? 0);
  if (Math.abs(contrast - 1) > 0.005) parts.push(`contrast(${contrast})`);
  if (Math.abs(saturate - 1) > 0.005) parts.push(`saturate(${saturate})`);
  if (Math.abs(brightness - 1) > 0.005) parts.push(`brightness(${brightness})`);
  if (warmth > 1) parts.push(`sepia(${(warmth / 100).toFixed(2)})`);
  if (warmth < -1) parts.push(`hue-rotate(${Math.round(warmth * 0.6)}deg)`);
  return parts.length ? parts.join(' ') : undefined;
}

/** A picture that does not load leaves a hole instead of failing the whole export. */
const MISSING_IMAGE = {
  imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
  onImageErrorHandler: () => {},
};

/** One click fills the form: a game of each popular kind, to see what the studio can draw. */
const COVER_IDEAS = [
  { label: 'Magia', title: 'School of Magic', concept: 'impari incantesimi e pozioni in una scuola di maghi' },
  { label: 'Zombie', title: 'Last Day', concept: 'sopravvivi all’apocalisse zombie' },
  { label: 'Prigione', title: 'Prison Escape', concept: 'evadi dalla prigione senza farti vedere dalle guardie' },
  { label: 'Calcio', title: 'Goal Legends', concept: 'segna il gol della vittoria nello stadio' },
  { label: 'Moda', title: 'Dress to Win', concept: 'scegli il vestito e vinci la sfilata di moda' },
  { label: 'Fattoria', title: 'Grow a Farm', concept: 'pianta semi e raccogli carote' },
  { label: 'Corse', title: 'Turbo Race', concept: 'guida auto velocissime sulla pista' },
  { label: 'Dinosauri', title: 'Dino Escape', concept: 'scappa dai dinosauri nella giungla' },
];

const fillCoverForm = ({ title, concept }) => (e) => {
  const { elements } = e.currentTarget.form;
  elements.namedItem('title').value = title;
  elements.namedItem('concept').value = concept;
};

export const InteractiveCanvas = forwardRef(function InteractiveCanvas(
  {
    scene,
    selectedId,
    selectedIds = [],
    onSelect,
    onSelectMany,
    onUpdateLayer,
    onUpdateLayersBatch,
    onCommitHistory,
    onDuplicateLayer,
    onDeleteLayer,
    onDeleteLayersMany,
    onDuplicateLayersMany,
    onMoveLayer,
    onReorderLayerExtreme,
    onOpenInspector,
    onAddQuickLayer,
    onCreateCover,
    onAskAiForLayer,
    onDropImageFile,
    onDrop3dModelFile,
    onVisualBoundsChange,
    bridgeUrl,
    bridgeOnline,
    zoomMode,
    customZoom,
    onZoomChange,
    showSafeZones,
    showCompGrid = false,
    snapEnabled,
    viewControls,
  },
  ref
) {
  const viewportRef = useRef(null);
  const stageRef = useRef(null);
  const emptyUploadRef = useRef(null);
  const emptyModelRef = useRef(null);
  const [fitScale, setFitScale] = useState(0.5);
  const [editingTextId, setEditingTextId] = useState(null);
  const [snapLines, setSnapLines] = useState({ x: null, y: null });
  const [dragHud, setDragHud] = useState(null);
  const [isDragOverFile, setIsDragOverFile] = useState(false);
  const [showAgentGuides, setShowAgentGuides] = useState(false);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);
  const [contextMenu, setContextMenu] = useState(null);
  const [marquee, setMarquee] = useState(null);
  const [orbit3dMode, setOrbit3dMode] = useState(false);
  const [liveVisualBounds, setLiveVisualBounds] = useState({});
  const liveVisualBoundsRef = useRef({});
  liveVisualBoundsRef.current = liveVisualBounds;

  const scale = zoomMode === 'fit' ? fitScale : customZoom;

  useEffect(() => {
    if (zoomMode === 'fit') setPanOffset({ x: 0, y: 0 });
  }, [zoomMode, scene.width, scene.height]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' && !e.repeat) setSpaceDown(true);
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const calc = () => {
      const pad = 84;
      const availW = Math.max(200, el.clientWidth - pad);
      const availH = Math.max(180, el.clientHeight - pad);
      const next = Math.min(availW / scene.width, availH / scene.height, 1);
      setFitScale(next);
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scene.width, scene.height]);

  useEffect(() => {
    if (editingTextId && editingTextId !== selectedId) {
      setEditingTextId(null);
    }
  }, [selectedId, editingTextId]);

  const selectedLayer = scene.layers.find((l) => l.id === selectedId) || null;
  const activeMultiIds = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
  const multiSelectedLayers = scene.layers.filter((l) => activeMultiIds.includes(l.id));
  const isMultiSelect = multiSelectedLayers.length > 1;
  const isSelected3d = selectedLayer && (selectedLayer.type === 'model3d' || selectedLayer.type === 'prop3d');

  useEffect(() => {
    if (!isSelected3d && orbit3dMode) setOrbit3dMode(false);
  }, [isSelected3d, orbit3dMode]);

  // Continuously measure REAL tight pixel visualBounds for snapping, UI ink-box preview, & Bridge sync!
  useEffect(() => {
    let cancelled = false;
    const measure = (settled = false) => {
      if (cancelled || !stageRef.current) return;
      const bounds = measureStageVisualBounds(scene, stageRef.current);
      setLiveVisualBounds(bounds);
      onVisualBoundsChange?.(bounds, settled);
    };
    const t1 = setTimeout(measure, 90);
    const t2 = setTimeout(() => measure(true), 420);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      }).catch(() => {});
    }
    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [scene, onVisualBoundsChange]);

  const hasCustomCodeLayer = useMemo(
    () => (scene.layers || []).some((l) => l.visible !== false && l.type === 'code'),
    [scene.layers]
  );

  useImperativeHandle(ref, () => ({
    getScale: () => scale,
    async exportImage(format = 'png', pixelRatio = 1) {
      if (!stageRef.current) throw new Error('Stage non pronto');
      if (!hasCustomCodeLayer) {
        const res = await compositeSceneToDataUrl(scene, stageRef.current, {
          format,
          pixelRatio,
          quality: 0.94,
          withGuides: false,
        });
        return res.dataUrl;
      }
      const opts = {
        width: scene.width,
        height: scene.height,
        pixelRatio,
        cacheBust: false,
        includeQueryParams: true,
        ...MISSING_IMAGE,
        backgroundColor: scene.background?.color || '#090b12',
        style: { transform: 'scale(1)', transformOrigin: 'top left' },
      };
      if (format === 'jpg' || format === 'jpeg') {
        return await toJpeg(stageRef.current, { ...opts, quality: 0.94 });
      }
      return await toPng(stageRef.current, opts);
    },
    async captureMiniThumb() {
      if (!stageRef.current) return '';
      try {
        const res = await compositeSceneToDataUrl(scene, stageRef.current, {
          format: 'jpg',
          pixelRatio: Math.min(0.45, 760 / Math.max(1, scene.width)),
          quality: 0.85,
          withGuides: false,
        });
        return res.dataUrl;
      } catch {
        return '';
      }
    },
    async capturePreviewDataUrl() {
      if (!stageRef.current) return null;
      try {
        const res = await compositeSceneToDataUrl(scene, stageRef.current, {
          format: 'png',
          pixelRatio: scene.width > 1200 ? 0.55 : 0.8,
          withGuides: false,
        });
        return res.dataUrl;
      } catch {
        return null;
      }
    },
    measureVisualBounds() {
      if (!stageRef.current) return {};
      const bounds = measureStageVisualBounds(scene, stageRef.current);
      setLiveVisualBounds(bounds);
      return bounds;
    },
    async renderForAgent(format = 'png', pixelRatio = 0.65, withGuides = false) {
      if (!stageRef.current) throw new Error('Canvas stage not mounted');
      const ratio = Math.max(0.25, Math.min(2, Number(pixelRatio) || 0.65));
      if (!hasCustomCodeLayer) {
        return await compositeSceneToDataUrl(scene, stageRef.current, {
          format,
          pixelRatio: ratio,
          quality: 0.92,
          withGuides: Boolean(withGuides),
        });
      }
      const visualBounds = measureStageVisualBounds(scene, stageRef.current);
      setLiveVisualBounds(visualBounds);
      if (withGuides) {
        setShowAgentGuides(true);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
      try {
        const opts = {
          width: scene.width,
          height: scene.height,
          pixelRatio: ratio,
          cacheBust: false,
          includeQueryParams: true,
          ...MISSING_IMAGE,
          backgroundColor: scene.background?.color || '#090b12',
          style: { transform: 'scale(1)', transformOrigin: 'top left' },
        };
        const dataUrl =
          format === 'jpg' || format === 'jpeg'
            ? await toJpeg(stageRef.current, { ...opts, quality: 0.92 })
            : await toPng(stageRef.current, opts);
        return {
          dataUrl,
          width: Math.round(scene.width * ratio),
          height: Math.round(scene.height * ratio),
          visualBounds,
        };
      } finally {
        if (withGuides) {
          setShowAgentGuides(false);
        }
      }
    },
  }));

  const selectedIndex = selectedLayer ? scene.layers.findIndex((l) => l.id === selectedLayer.id) : -1;
  const gradeFilter = useMemo(() => buildLiveGradeCssFilter(scene.colorGrade), [scene.colorGrade]);
  const gradeVignette = Math.max(0, Math.min(0.85, Number(scene.colorGrade?.vignette || 0)));

  // ---- Interactive 3D Orbit Drag for external .GLB/.OBJ model3d ----
  const startOrbit3d = (e) => {
    if (!selectedLayer || !isSelected3d) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origYaw = Number(selectedLayer.yaw ?? 0.45);
    const origPitch = Number(selectedLayer.pitch ?? 0.2);

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const nextYaw = Math.max(-3.14, Math.min(3.14, Number((origYaw + dx * 0.01).toFixed(2))));
      const nextPitch = Math.max(-1.2, Math.min(1.2, Number((origPitch + dy * 0.008).toFixed(2))));
      setDragHud(`Yaw ${nextYaw} · Pitch ${nextPitch}`);
      onUpdateLayer(selectedLayer.id, { yaw: nextYaw, pitch: nextPitch }, false);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setDragHud(null);
      onCommitHistory?.();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // ---- Marquee Rubber-Band Selection on Empty Viewport ----
  const startMarquee = (e) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const startX = (e.clientX - rect.left) / scale;
    const startY = (e.clientY - rect.top) / scale;
    let dragged = false;

    const onMove = (ev) => {
      const curX = (ev.clientX - rect.left) / scale;
      const curY = (ev.clientY - rect.top) / scale;
      if (Math.hypot(curX - startX, curY - startY) > 6) dragged = true;
      if (!dragged) return;
      setMarquee({
        x: Math.min(startX, curX),
        y: Math.min(startY, curY),
        w: Math.abs(curX - startX),
        h: Math.abs(curY - startY),
      });
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (dragged) {
        const curX = (ev.clientX - rect.left) / scale;
        const curY = (ev.clientY - rect.top) / scale;
        const mx1 = Math.min(startX, curX);
        const my1 = Math.min(startY, curY);
        const mx2 = Math.max(startX, curX);
        const my2 = Math.max(startY, curY);
        const hits = scene.layers
          .filter((l) => {
            if (!l.visible || l.locked) return false;
            if (l.type === 'frame' || l.type === 'world3d') return false;
            if (l.type === 'image' && l.objectFit === 'cover' && l.width >= scene.width * 0.85 && l.height >= scene.height * 0.85) return false;
            if (l.type === 'vfx' && l.width >= scene.width * 0.72 && l.height >= scene.height * 0.72) return false;
            const vb = resolveLayerVisualBounds(l, liveVisualBoundsRef.current);
            return vb.x < mx2 && vb.right > mx1 && vb.y < my2 && vb.bottom > my1;
          })
          .map((l) => l.id);
        onSelectMany?.(hits);
      } else {
        onSelect(null);
      }
      setMarquee(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // ---- Multi-Selection Alignment Helpers (Aligned by REAL visualBounds!) ----
  const alignSelectedLayers = (mode) => {
    const movable = multiSelectedLayers.filter((l) => !l.locked);
    if (movable.length < 2) return;
    const vbMap = liveVisualBoundsRef.current;
    const items = movable.map((l) => ({ l, vb: resolveLayerVisualBounds(l, vbMap) }));
    const minX = Math.min(...items.map((i) => i.vb.x));
    const maxRight = Math.max(...items.map((i) => i.vb.right));
    const minY = Math.min(...items.map((i) => i.vb.y));
    const maxBottom = Math.max(...items.map((i) => i.vb.bottom));
    const midX = (minX + maxRight) / 2;
    const midY = (minY + maxBottom) / 2;

    const patches = {};
    for (const { l, vb } of items) {
      if (mode === 'left') patches[l.id] = { x: Math.round(l.x + (minX - vb.x)) };
      else if (mode === 'center-x') patches[l.id] = { x: Math.round(l.x + (midX - vb.cx)) };
      else if (mode === 'right') patches[l.id] = { x: Math.round(l.x + (maxRight - vb.right)) };
      else if (mode === 'top') patches[l.id] = { y: Math.round(l.y + (minY - vb.y)) };
      else if (mode === 'center-y') patches[l.id] = { y: Math.round(l.y + (midY - vb.cy)) };
      else if (mode === 'bottom') patches[l.id] = { y: Math.round(l.y + (maxBottom - vb.bottom)) };
    }
    onUpdateLayersBatch?.(patches, true);
  };

  // ---- Canvas Pan (Space+Drag or Middle Mouse) ----
  const startPan = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { ...panOffset };
    const onMove = (ev) => {
      setPanOffset({ x: orig.x + (ev.clientX - startX), y: orig.y + (ev.clientY - startY) });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // ---- Drag to Move (Single OR Multi-Select Group Move with Canvas + Layer-to-Layer Smart Snap) ----
  const startMove = (e, layer) => {
    if (e.button === 1 || spaceDown) {
      startPan(e);
      return;
    }
    if (e.button !== 0) return;
    e.stopPropagation();
    setContextMenu(null);

    if (e.shiftKey) {
      onSelect(layer.id, { toggle: true });
      return;
    }

    const alreadyInGroup = activeMultiIds.includes(layer.id) && activeMultiIds.length > 1;
    if (!alreadyInGroup) {
      onSelect(layer.id);
    }
    if (layer.locked || editingTextId === layer.id) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = layer.x;
    const origY = layer.y;
    const groupOrig = alreadyInGroup
      ? multiSelectedLayers.filter((l) => !l.locked).map((l) => ({ id: l.id, x: l.x, y: l.y }))
      : null;
    let moved = false;

    const snapTargetsX = [
      0,
      Math.round(scene.width * 0.045),
      Math.round(scene.width / 3),
      scene.width / 2,
      Math.round((scene.width * 2) / 3),
      Math.round(scene.width * 0.955),
      scene.width,
    ];
    const snapTargetsY = [
      0,
      Math.round(scene.height * 0.05),
      Math.round(scene.height / 3),
      scene.height / 2,
      Math.round((scene.height * 2) / 3),
      Math.round(scene.height * 0.84),
      scene.height,
    ];

    // Add other visible non-full-bleed layers' REAL visualBounds edges & centers as snap targets!
    const vbMap = liveVisualBoundsRef.current;
    const selfVb = resolveLayerVisualBounds(layer, vbMap);
    const padL = selfVb.x - origX;
    const padT = selfVb.y - origY;
    const visW = selfVb.width;
    const visH = selfVb.height;

    for (const other of scene.layers) {
      if (other.id === layer.id || other.visible === false) continue;
      if (other.type === 'frame') continue;
      if (other.width >= scene.width * 0.85 && other.height >= scene.height * 0.85) continue;
      const ovb = resolveLayerVisualBounds(other, vbMap);
      snapTargetsX.push(ovb.x, ovb.cx, ovb.right);
      snapTargetsY.push(ovb.y, ovb.cy, ovb.bottom);
    }

    const threshold = 9 / Math.max(0.25, scale);

    const onMove = (ev) => {
      const dx = (ev.clientX - startClientX) / scale;
      const dy = (ev.clientY - startClientY) / scale;
      if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) moved = true;

      let nextX = Math.round(origX + dx);
      let nextY = Math.round(origY + dy);
      let guideX = null;
      let guideY = null;

      if (snapEnabled && !ev.altKey) {
        const visLeft = nextX + padL;
        const visCx = visLeft + visW / 2;
        const visRight = visLeft + visW;
        const visTop = nextY + padT;
        const visCy = visTop + visH / 2;
        const visBottom = visTop + visH;

        for (const tx of snapTargetsX) {
          if (Math.abs(visCx - tx) < threshold) {
            nextX = Math.round(tx - visW / 2 - padL);
            guideX = tx;
            break;
          }
          if (Math.abs(visLeft - tx) < threshold) {
            nextX = Math.round(tx - padL);
            guideX = tx;
            break;
          }
          if (Math.abs(visRight - tx) < threshold) {
            nextX = Math.round(tx - visW - padL);
            guideX = tx;
            break;
          }
        }
        for (const ty of snapTargetsY) {
          if (Math.abs(visCy - ty) < threshold) {
            nextY = Math.round(ty - visH / 2 - padT);
            guideY = ty;
            break;
          }
          if (Math.abs(visTop - ty) < threshold) {
            nextY = Math.round(ty - padT);
            guideY = ty;
            break;
          }
          if (Math.abs(visBottom - ty) < threshold) {
            nextY = Math.round(ty - visH - padT);
            guideY = ty;
            break;
          }
        }
      }

      setSnapLines({ x: guideX, y: guideY });
      if (groupOrig) {
        const appliedDx = nextX - origX;
        const appliedDy = nextY - origY;
        setDragHud(`Gruppo (${groupOrig.length}) · ΔX ${appliedDx} ΔY ${appliedDy}`);
        const patches = {};
        for (const item of groupOrig) {
          patches[item.id] = { x: item.x + appliedDx, y: item.y + appliedDy };
        }
        onUpdateLayersBatch?.(patches, false);
      } else {
        setDragHud(`X ${nextX}  Y ${nextY}`);
        onUpdateLayer(layer.id, { x: nextX, y: nextY }, false);
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setSnapLines({ x: null, y: null });
      setDragHud(null);
      if (moved) onCommitHistory?.();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // ---- Drag Handle to Resize ----
  const startResize = (e, layer, handleId) => {
    e.stopPropagation();
    e.preventDefault();
    if (layer.locked) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const orig = {
      x: layer.x,
      y: layer.y,
      w: layer.width,
      h: layer.height,
      fontSize: layer.fontSize,
    };
    const aspect = orig.w / Math.max(1, orig.h);
    const isCorner = handleId.length === 2;

    const onMove = (ev) => {
      const dx = (ev.clientX - startClientX) / scale;
      const dy = (ev.clientY - startClientY) / scale;

      let x = orig.x;
      let y = orig.y;
      let w = orig.w;
      let h = orig.h;

      if (handleId.includes('e')) w = Math.max(40, orig.w + dx);
      if (handleId.includes('s')) h = Math.max(32, orig.h + dy);
      if (handleId.includes('w')) {
        const nextW = Math.max(40, orig.w - dx);
        x = orig.x + (orig.w - nextW);
        w = nextW;
      }
      if (handleId.includes('n')) {
        const nextH = Math.max(32, orig.h - dy);
        y = orig.y + (orig.h - nextH);
        h = nextH;
      }

      const lockAspect = ev.shiftKey || (isCorner && (layer.type === 'image' || layer.type === 'text'));
      if (lockAspect && isCorner) {
        const ratioW = w / orig.w;
        const ratioH = h / orig.h;
        const uniform = Math.abs(ratioW - 1) > Math.abs(ratioH - 1) ? ratioW : ratioH;
        const nextW = Math.max(40, orig.w * uniform);
        const nextH = Math.max(32, nextW / aspect);
        if (handleId.includes('w')) x = orig.x + (orig.w - nextW);
        if (handleId.includes('n')) y = orig.y + (orig.h - nextH);
        w = nextW;
        h = nextH;
      }

      const patch = {
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(w),
        height: Math.round(h),
      };

      if (isCorner && (layer.type === 'text' || layer.type === 'badge') && orig.fontSize) {
        const fontScale = w / Math.max(1, orig.w);
        patch.fontSize = Math.max(14, Math.round(orig.fontSize * fontScale));
      }

      setDragHud(`${patch.width} × ${patch.height}`);
      onUpdateLayer(layer.id, patch, false);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setDragHud(null);
      onCommitHistory?.();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // ---- Drag Handle to Rotate ----
  const startRotate = (e, layer) => {
    e.stopPropagation();
    e.preventDefault();
    if (layer.locked || !stageRef.current) return;

    const rect = stageRef.current.getBoundingClientRect();
    const cx = rect.left + (layer.x + layer.width / 2) * scale;
    const cy = rect.top + (layer.y + layer.height / 2) * scale;

    const onMove = (ev) => {
      const rad = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      let deg = Math.round((rad * 180) / Math.PI + 90);
      if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
      if (Math.abs(deg) <= 2) deg = 0;
      setDragHud(`${deg}°`);
      onUpdateLayer(layer.id, { rotation: deg }, false);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setDragHud(null);
      onCommitHistory?.();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const next = Math.min(1.6, Math.max(0.18, scale + (e.deltaY < 0 ? 0.08 : -0.08)));
    onZoomChange?.(Number(next.toFixed(2)));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    if (/\.(glb|gltf|obj)$/i.test(file.name)) {
      onDrop3dModelFile?.(null, file);
    } else if (file.type.startsWith('image/')) {
      onDropImageFile?.(file);
    }
  };

  const handleLayerContextMenu = (e, layer) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect(layer.id);
    const rect = viewportRef.current?.getBoundingClientRect();
    setContextMenu({
      layer,
      x: Math.min((rect?.width || 800) - 210, Math.max(8, e.clientX - (rect?.left || 0))),
      y: Math.min((rect?.height || 600) - 270, Math.max(8, e.clientY - (rect?.top || 0))),
    });
  };

  const stageBg =
    scene.background?.type === 'solid'
      ? scene.background.color
      : scene.background?.gradient || scene.background?.color || '#090b12';

  const scaledW = Math.round(scene.width * scale);
  const scaledH = Math.round(scene.height * scale);

  return (
    <div
      ref={viewportRef}
      className={`canvas-viewport ${isDragOverFile ? 'drag-over' : ''}`}
      style={{ cursor: spaceDown ? 'grab' : undefined }}
      onPointerDown={(e) => {
        setContextMenu(null);
        if (orbit3dMode && isSelected3d) {
          startOrbit3d(e);
          return;
        }
        if (e.button === 1 || spaceDown) {
          startPan(e);
          return;
        }
        if (e.button === 0) {
          startMarquee(e);
        }
      }}
      onWheel={(e) => {
        if (orbit3dMode && isSelected3d) {
          e.preventDefault();
          const nextZoom = Math.max(0.5, Math.min(2.2, Number(((selectedLayer.zoom ?? 1.05) + (e.deltaY < 0 ? 0.08 : -0.08)).toFixed(2))));
          onUpdateLayer(selectedLayer.id, { zoom: nextZoom }, true);
          return;
        }
        handleWheel(e);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOverFile(true);
      }}
      onDragLeave={() => setIsDragOverFile(false)}
      onDrop={handleDrop}
    >
      {/* Floating Contextual Quick-Action Toolbar (Multi-Select OR Single Layer) */}
      {isMultiSelect ? (
        <div className="floating-action-bar" onPointerDown={(e) => e.stopPropagation()}>
          <span className="floating-layer-tag">{multiSelectedLayers.length} layer selezionati</span>
          <div className="divider-v" />
          <button className="icon-btn" title="Allinea a sinistra" onClick={() => alignSelectedLayers('left')}>
            <AlignStartVertical size={13} />
          </button>
          <button className="icon-btn" title="Allinea centro X" onClick={() => alignSelectedLayers('center-x')}>
            <AlignCenterHorizontal size={13} />
          </button>
          <button className="icon-btn" title="Allinea a destra" onClick={() => alignSelectedLayers('right')}>
            <AlignEndVertical size={13} />
          </button>
          <div className="divider-v" />
          <button className="icon-btn" title="Allinea in alto" onClick={() => alignSelectedLayers('top')}>
            <AlignStartHorizontal size={13} />
          </button>
          <button className="icon-btn" title="Allinea centro Y" onClick={() => alignSelectedLayers('center-y')}>
            <AlignCenterVertical size={13} />
          </button>
          <button className="icon-btn" title="Allinea in basso" onClick={() => alignSelectedLayers('bottom')}>
            <AlignEndHorizontal size={13} />
          </button>
          <div className="divider-v" />
          <button className="icon-btn" title="Duplica tutti" onClick={() => onDuplicateLayersMany?.(activeMultiIds)}>
            <Copy size={13} />
          </button>
          <button className="icon-btn" title="Elimina tutti" onClick={() => onDeleteLayersMany?.(activeMultiIds)}>
            <Trash2 size={13} />
          </button>
        </div>
      ) : selectedLayer ? (
        <div
          className="floating-action-bar"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span className="floating-layer-tag">{selectedLayer.name}</span>
          <div className="divider-v" />
          {isSelected3d && (
            <>
              <button
                className={`btn ${orbit3dMode ? 'btn-blue' : 'btn-outline'}`}
                style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                onClick={() => setOrbit3dMode((v) => !v)}
                title="Trascina sul canvas per ruotare in tempo reale la telecamera o il modello 3D"
              >
                <Orbit size={12} /> {orbit3dMode ? 'Esci Orbita 3D' : 'Orbita 3D'}
              </button>
              <div className="divider-v" />
            </>
          )}
          <button
            className="icon-btn"
            disabled={selectedLayer.locked}
            title="Centra orizzontalmente (pixel reali)"
            onClick={() => {
              const vb = resolveLayerVisualBounds(selectedLayer, liveVisualBoundsRef.current);
              onUpdateLayer(
                selectedLayer.id,
                { x: Math.round(selectedLayer.x + (scene.width / 2 - vb.cx)) },
                true
              );
            }}
          >
            <AlignCenterHorizontal size={13} />
          </button>
          <button
            className="icon-btn"
            disabled={selectedLayer.locked}
            title="Centra verticalmente (pixel reali)"
            onClick={() => {
              const vb = resolveLayerVisualBounds(selectedLayer, liveVisualBoundsRef.current);
              onUpdateLayer(
                selectedLayer.id,
                { y: Math.round(selectedLayer.y + (scene.height / 2 - vb.cy)) },
                true
              );
            }}
          >
            <AlignCenterVertical size={13} />
          </button>
          {(selectedLayer.type === 'image' || selectedLayer.type === 'shape') && (
            <button
              className={`icon-btn ${selectedLayer.flipX ? 'active' : ''}`}
              disabled={selectedLayer.locked}
              title="Specchia orizzontalmente"
              onClick={() => onUpdateLayer(selectedLayer.id, { flipX: !selectedLayer.flipX }, true)}
            >
              <FlipHorizontal size={13} />
            </button>
          )}
          <div className="divider-v" />
          <button
            className="icon-btn"
            disabled={selectedIndex >= scene.layers.length - 1}
            title="Porta avanti"
            onClick={() => onMoveLayer?.(selectedLayer.id, 1)}
          >
            <ArrowUp size={13} />
          </button>
          <button
            className="icon-btn"
            disabled={selectedIndex <= 0}
            title="Porta indietro"
            onClick={() => onMoveLayer?.(selectedLayer.id, -1)}
          >
            <ArrowDown size={13} />
          </button>
          <button
            className="icon-btn"
            title="Duplica (Ctrl+D)"
            onClick={() => onDuplicateLayer?.(selectedLayer.id)}
          >
            <Copy size={13} />
          </button>
          <button
            className={`icon-btn ${selectedLayer.locked ? 'active' : ''}`}
            title={selectedLayer.locked ? 'Sblocca layer' : 'Blocca layer'}
            onClick={() => onUpdateLayer(selectedLayer.id, { locked: !selectedLayer.locked }, true)}
          >
            {selectedLayer.locked ? <Lock size={13} /> : <Unlock size={13} />}
          </button>
          <div className="divider-v" />
          <button
            className="btn"
            style={{ height: 24, padding: '0 7px', fontSize: 11 }}
            onClick={() => onOpenInspector?.()}
            title="Apri Proprietà a sinistra"
          >
            <Sliders size={12} /> Proprietà
          </button>
          <button
            className="icon-btn"
            title="Elimina (Canc)"
            onClick={() => onDeleteLayer?.(selectedLayer.id)}
          >
            <Trash2 size={13} />
          </button>
        </div>
      ) : null}

      <div
        className="stage-shell"
        style={{
          width: scaledW,
          height: scaledH,
          transform: panOffset.x || panOffset.y ? `translate(${panOffset.x}px, ${panOffset.y}px)` : undefined,
        }}
      >
        {/* Native-Resolution Exportable Stage */}
        <div
          ref={stageRef}
          id="stage-export"
          style={{
            position: 'relative',
            width: scene.width,
            height: scene.height,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            overflow: 'hidden',
            background: stageBg,
          }}
        >
          {/* Color-Graded Scene Content Wrapper */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              filter: gradeFilter,
            }}
          >
            <StageContext.Provider value={scene}>
            {scene.layers.map((layer) => {
              if (!layer.visible) return null;
              const isFullScreenOverlay =
                (layer.type === 'vfx' || layer.type === 'frame') &&
                layer.id !== selectedId &&
                layer.width >= scene.width * 0.72 &&
                layer.height >= scene.height * 0.72;
              const isInteractive = !layer.locked && !isFullScreenOverlay && !spaceDown;
              return (
                <div
                  key={layer.id}
                  data-layer-id={layer.id}
                  onPointerDown={(e) => {
                    if (!isInteractive) return;
                    startMove(e, layer);
                  }}
                  onContextMenu={(e) => {
                    if (!isInteractive) return;
                    handleLayerContextMenu(e, layer);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (!layer.locked && (layer.type === 'text' || layer.type === 'badge')) {
                      setEditingTextId(layer.id);
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: layer.x,
                    top: layer.y,
                    width: layer.width,
                    height: layer.height,
                    transform: `rotate(${layer.rotation || 0}deg)`,
                    transformOrigin: 'center center',
                    opacity: layer.opacity ?? 1,
                    mixBlendMode: layer.blendMode || 'normal',
                    cursor: isInteractive ? 'move' : 'default',
                    userSelect: 'none',
                    pointerEvents: isInteractive ? 'auto' : 'none',
                  }}
                >
                  <LayerRenderer
                    layer={layer}
                    bridgeUrl={bridgeUrl}
                    isEditingText={editingTextId === layer.id}
                    onCommitText={(val) => {
                      onUpdateLayer(layer.id, { text: val }, true);
                      setEditingTextId(null);
                    }}
                  />
                </div>
              );
            })}
            </StageContext.Provider>

            {/* Global Color-Grade Vignette Pass */}
            {gradeVignette > 0.01 && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  background: `radial-gradient(ellipse at center, transparent 48%, rgba(4, 6, 14, ${gradeVignette}) 100%)`,
                }}
              />
            )}
          </div>

          {/* Optional Rule-of-Thirds & Focal Crosshair Composition Grid (Non-Exported Overlay) */}
          {showCompGrid && (
            <svg
              width={scene.width}
              height={scene.height}
              viewBox={`0 0 ${scene.width} ${scene.height}`}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 9000 }}
            >
              {[1 / 3, 2 / 3].map((f, i) => (
                <React.Fragment key={i}>
                  <line x1={scene.width * f} y1={0} x2={scene.width * f} y2={scene.height} stroke="rgba(255,255,255,0.28)" strokeWidth={2} strokeDasharray="12 10" />
                  <line x1={0} y1={scene.height * f} x2={scene.width} y2={scene.height * f} stroke="rgba(255,255,255,0.28)" strokeWidth={2} strokeDasharray="12 10" />
                </React.Fragment>
              ))}
              {[1 / 3, 2 / 3].flatMap((fx) =>
                [1 / 3, 2 / 3].map((fy) => (
                  <circle
                    key={`${fx}-${fy}`}
                    cx={scene.width * fx}
                    cy={scene.height * fy}
                    r={11}
                    fill="none"
                    stroke="rgba(56,189,248,0.85)"
                    strokeWidth={3}
                  />
                ))
              )}
            </svg>
          )}

          {/* Temporary Spatial Debug Guides Overlay (ONLY rendered during Agent Vision withGuides=true) */}
          {showAgentGuides && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                zIndex: 9999,
                fontFamily: 'JetBrains Mono, monospace',
              }}
            >
              {/* 3x3 Rule of Thirds & Center Crosshair */}
              <svg
                width={scene.width}
                height={scene.height}
                viewBox={`0 0 ${scene.width} ${scene.height}`}
                style={{ position: 'absolute', inset: 0 }}
              >
                {[1 / 3, 0.5, 2 / 3].map((f, i) => (
                  <line
                    key={`vx-${i}`}
                    x1={scene.width * f}
                    y1={0}
                    x2={scene.width * f}
                    y2={scene.height}
                    stroke={f === 0.5 ? 'rgba(56,189,248,0.65)' : 'rgba(255,255,255,0.32)'}
                    strokeWidth={f === 0.5 ? 2 : 1.5}
                    strokeDasharray="10 8"
                  />
                ))}
                {[1 / 3, 0.5, 2 / 3].map((f, i) => (
                  <line
                    key={`hy-${i}`}
                    x1={0}
                    y1={scene.height * f}
                    x2={scene.width}
                    y2={scene.height * f}
                    stroke={f === 0.5 ? 'rgba(56,189,248,0.65)' : 'rgba(255,255,255,0.32)'}
                    strokeWidth={f === 0.5 ? 2 : 1.5}
                    strokeDasharray="10 8"
                  />
                ))}
                {/* Safe Margin Frame */}
                <rect
                  x={scene.width * 0.04}
                  y={scene.height * 0.05}
                  width={scene.width * 0.92}
                  height={scene.height * 0.9}
                  fill="none"
                  stroke="rgba(74, 222, 128, 0.65)"
                  strokeWidth={3}
                  strokeDasharray="14 8"
                />
                {/* Roblox UI Bottom Danger Corners */}
                <rect
                  x={0}
                  y={scene.height * 0.84}
                  width={scene.width * 0.2}
                  height={scene.height * 0.16}
                  fill="rgba(239, 68, 68, 0.22)"
                  stroke="#ef4444"
                  strokeWidth={3}
                />
                <rect
                  x={scene.width * 0.78}
                  y={scene.height * 0.84}
                  width={scene.width * 0.22}
                  height={scene.height * 0.16}
                  fill="rgba(239, 68, 68, 0.22)"
                  stroke="#ef4444"
                  strokeWidth={3}
                />
              </svg>

              {/* Pixel Coordinate Ruler Ticks */}
              {[0.25, 0.5, 0.75].map((f) => (
                <div
                  key={`tx-${f}`}
                  style={{
                    position: 'absolute',
                    left: Math.round(scene.width * f),
                    top: 6,
                    transform: 'translateX(-50%)',
                    background: 'rgba(9,11,18,0.85)',
                    color: '#e2e8f0',
                    fontSize: Math.max(12, Math.round(scene.width * 0.011)),
                    padding: '2px 6px',
                    borderRadius: 4,
                  }}
                >
                  x={Math.round(scene.width * f)}
                </div>
              ))}
              {[0.25, 0.5, 0.75].map((f) => (
                <div
                  key={`ty-${f}`}
                  style={{
                    position: 'absolute',
                    left: 6,
                    top: Math.round(scene.height * f),
                    transform: 'translateY(-50%)',
                    background: 'rgba(9,11,18,0.85)',
                    color: '#e2e8f0',
                    fontSize: Math.max(12, Math.round(scene.width * 0.011)),
                    padding: '2px 6px',
                    borderRadius: 4,
                  }}
                >
                  y={Math.round(scene.height * f)}
                </div>
              ))}

              {/* Layer TIGHT visualBounds Boxes + IDs for non-full-bleed visible layers */}
              {scene.layers.map((layer, idx) => {
                if (layer.visible === false) return null;
                if (layer.type === 'frame' || layer.type === 'world3d') return null;
                if (layer.type === 'image' && layer.objectFit === 'cover' && layer.width >= scene.width * 0.85 && layer.height >= scene.height * 0.85) return null;
                if (layer.type === 'vfx' && layer.width >= scene.width * 0.7 && layer.height >= scene.height * 0.7) {
                  return null;
                }
                const col = GUIDE_COLORS[idx % GUIDE_COLORS.length];
                const fontSize = Math.max(13, Math.round(scene.width * 0.012));
                const vb = resolveLayerVisualBounds(layer, liveVisualBounds);
                return (
                  <div
                    key={`guide-${layer.id}`}
                    style={{
                      position: 'absolute',
                      left: vb.x,
                      top: vb.y,
                      width: vb.width,
                      height: vb.height,
                      border: `3px solid ${col}`,
                      boxSizing: 'border-box',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        ...(layer.type === 'shape' ? { bottom: 0 } : { top: 0 }),
                        left: 0,
                        background: 'rgba(9,11,18,0.92)',
                        color: col,
                        fontSize,
                        fontWeight: 700,
                        padding: '3px 8px',
                        whiteSpace: 'nowrap',
                        borderRadius: 4,
                      }}
                    >
                      [z:{idx}] {layer.id} ({vb.x},{vb.y} {vb.width}×{vb.height})
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Non-Exported Interactive UI Overlay */}
        <div className="stage-overlay-layer">
          {scene.layers.length === 0 && (
            <div
              className="empty-stage-overlay"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <input
                ref={emptyUploadRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onDropImageFile?.(file);
                  e.target.value = '';
                }}
              />
              <input
                ref={emptyModelRef}
                type="file"
                accept=".glb,.gltf,.obj"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onDrop3dModelFile?.(null, file);
                  e.target.value = '';
                }}
              />
              <div className="empty-stage-card">
                <div className="empty-stage-title">Crea una copertina</div>
                <form
                  className="empty-stage-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const { title, concept } = Object.fromEntries(new FormData(e.currentTarget));
                    if (title.trim()) onCreateCover?.({ title: title.trim(), concept: concept.trim() });
                  }}
                >
                  <input className="field-input" name="title" aria-label="Titolo del gioco" placeholder="Titolo del gioco" maxLength={80} required />
                  <input className="field-input" name="concept" aria-label="Di cosa parla il gioco" placeholder="Di cosa parla? Es. scappi da un mostro nella scuola" maxLength={300} />
                  <div className="cover-ideas" role="group" aria-label="Idee da cui partire">
                    {COVER_IDEAS.map((idea) => (
                      <button key={idea.label} type="button" className="mini-chip" title={`${idea.title}: ${idea.concept}`} onClick={fillCoverForm(idea)}>
                        {idea.label}
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-primary" type="submit">
                    <Sparkles size={13} /> Crea
                  </button>
                </form>
                <div className="empty-stage-sub">
                  {bridgeOnline ? (
                    <>
                      Oppure chiedila al tuo agente AI, o parti da un tuo screenshot: trascinalo qui o premi <strong>Ctrl+V</strong>.
                    </>
                  ) : (
                    <>
                      Oppure parti da un tuo screenshot: trascinalo qui o premi <strong>Ctrl+V</strong>. Per farla creare a un agente AI, installa lo studio sul tuo computer.
                    </>
                  )}
                </div>

                <div className="empty-stage-actions">
                  <button className="btn btn-outline" onClick={() => emptyUploadRef.current?.click()}>
                    <Upload size={13} /> Carica immagine
                  </button>
                  <button className="btn btn-outline" onClick={() => emptyModelRef.current?.click()}>
                    <Cuboid size={13} /> Importa modello 3D
                  </button>
                  <button className="btn btn-outline" onClick={() => onAddQuickLayer?.('text')}>
                    <Type size={13} /> Titolo 3D
                  </button>
                  <button className="btn btn-outline" onClick={() => onAddQuickLayer?.('image')}>
                    <User size={13} /> Avatar Roblox
                  </button>
                </div>
              </div>
            </div>
          )}

          {showSafeZones && (
            <div className="safezone-overlay">
              <div className="safezone-grid" />
              <div className="safezone-border" />
              <span className="safezone-tag safezone-bl">Roblox UI</span>
              <span className="safezone-tag safezone-br">Badge / Rating</span>
            </div>
          )}

          {snapLines.x !== null && (
            <div className="snap-guide-v" style={{ left: Math.round(snapLines.x * scale) }} />
          )}
          {snapLines.y !== null && (
            <div className="snap-guide-h" style={{ top: Math.round(snapLines.y * scale) }} />
          )}

          {marquee && (
            <div
              className="marquee-box"
              style={{
                left: marquee.x * scale,
                top: marquee.y * scale,
                width: marquee.w * scale,
                height: marquee.h * scale,
              }}
            />
          )}

          {orbit3dMode && isSelected3d && (
            <div
              className="orbit3d-capture-overlay"
              onPointerDown={startOrbit3d}
            >
              <div className="orbit3d-banner">
                <Orbit size={13} /> Modalità Orbita 3D ({selectedLayer.name}) · Trascina per ruotare · Rotella per zoom
              </div>
            </div>
          )}

          {isMultiSelect &&
            multiSelectedLayers.map((ml) =>
              ml.visible ? (
                <div
                  key={`ms-${ml.id}`}
                  className="selection-box multi-sel-box"
                  style={{
                    left: ml.x * scale,
                    top: ml.y * scale,
                    width: ml.width * scale,
                    height: ml.height * scale,
                    transform: `rotate(${ml.rotation || 0}deg)`,
                  }}
                  onPointerDown={(e) => startMove(e, ml)}
                />
              ) : null
            )}

          {!isMultiSelect && selectedLayer && selectedLayer.visible && !orbit3dMode && (() => {
            const selVb = resolveLayerVisualBounds(selectedLayer, liveVisualBounds);
            const showTightInkBox = (selVb.wastedPaddingPct || 0) >= 12;
            return (
              <>
                {/* Subtle real-pixel visualBounds outline (always shows true ink edges inside resizable box!) */}
                {showTightInkBox && (
                  <div
                    style={{
                      position: 'absolute',
                      left: selVb.x * scale,
                      top: selVb.y * scale,
                      width: selVb.width * scale,
                      height: selVb.height * scale,
                      border: '1.5px dashed rgba(56, 189, 248, 0.85)',
                      pointerEvents: 'none',
                      boxSizing: 'border-box',
                      zIndex: 9,
                    }}
                  />
                )}
                <div
                  className={`selection-box ${selectedLayer.locked ? 'locked' : ''}`}
                  style={{
                    left: selectedLayer.x * scale,
                    top: selectedLayer.y * scale,
                    width: selectedLayer.width * scale,
                    height: selectedLayer.height * scale,
                    transform: `rotate(${selectedLayer.rotation || 0}deg)`,
                  }}
                  onPointerDown={(e) => startMove(e, selectedLayer)}
                  onContextMenu={(e) => handleLayerContextMenu(e, selectedLayer)}
                >
                  <div className="selection-label">
                    {selectedLayer.name}
                    {dragHud ? ` · ${dragHud}` : showTightInkBox ? ` · pixel ${selVb.width}×${selVb.height}` : ''}
                  </div>

                  {!selectedLayer.locked && (
                    <>
                      <div
                        className="rotate-handle"
                        onPointerDown={(e) => startRotate(e, selectedLayer)}
                        title="Trascina per ruotare (Shift = scatti da 15°)"
                      >
                        <RotateCw size={10} />
                      </div>

                      {HANDLES.map((h) => (
                        <div
                          key={h.id}
                          className="resize-handle"
                          style={{
                            left: `${h.x * 100}%`,
                            top: `${h.y * 100}%`,
                            cursor: h.cursor,
                          }}
                          onPointerDown={(e) => startResize(e, selectedLayer, h.id)}
                        />
                      ))}
                    </>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      </div>

      {/* Right-Click Layer Context Menu */}
      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="context-menu-title">{contextMenu.layer.name}</div>
          <button
            onClick={() => {
              onAskAiForLayer?.(contextMenu.layer);
              setContextMenu(null);
            }}
          >
            <Sparkles size={12} /> Chiedi all’AI su questo layer
          </button>
          <div className="context-sep" />
          <button
            onClick={() => {
              onUpdateLayer(
                contextMenu.layer.id,
                {
                  x: Math.round((scene.width - contextMenu.layer.width) / 2),
                  y: Math.round((scene.height - contextMenu.layer.height) / 2),
                },
                true
              );
              setContextMenu(null);
            }}
          >
            <AlignCenterHorizontal size={12} /> Centra sul Canvas
          </button>
          <button
            onClick={() => {
              onReorderLayerExtreme?.(contextMenu.layer.id, 'top');
              setContextMenu(null);
            }}
          >
            <ArrowUp size={12} /> Porta in Primo Piano
          </button>
          <button
            onClick={() => {
              onReorderLayerExtreme?.(contextMenu.layer.id, 'bottom');
              setContextMenu(null);
            }}
          >
            <ArrowDown size={12} /> Manda sullo Sfondo
          </button>
          <button
            onClick={() => {
              onDuplicateLayer?.(contextMenu.layer.id);
              setContextMenu(null);
            }}
          >
            <Copy size={12} /> Duplica (Ctrl+D)
          </button>
          <button
            onClick={() => {
              onUpdateLayer(contextMenu.layer.id, { locked: !contextMenu.layer.locked }, true);
              setContextMenu(null);
            }}
          >
            {contextMenu.layer.locked ? <Unlock size={12} /> : <Lock size={12} />}
            {contextMenu.layer.locked ? 'Sblocca Layer' : 'Blocca Layer'}
          </button>
          <div className="context-sep" />
          <button
            className="danger"
            onClick={() => {
              onDeleteLayer?.(contextMenu.layer.id);
              setContextMenu(null);
            }}
          >
            <Trash2 size={12} /> Elimina
          </button>
        </div>
      )}

      {/* Bottom Canvas Status Pill */}
      <div className="canvas-hud-bar">
        <span className="hide-tight">
          <strong>
            {scene.width}×{scene.height}
          </strong>
        </span>
        <span className="sep hide-tight">·</span>
        <span>{Math.round(scale * 100)}%</span>
        <span className="sep hide-tight">·</span>
        <span className="hide-tight" title="Shift+clic: selezione multipla · Ctrl+V: incolla un'immagine · Spazio: sposta la vista">
          {scene.layers.length} {scene.layers.length === 1 ? 'livello' : 'livelli'}
        </span>
        {viewControls && <span className="sep">|</span>}
        {viewControls}
      </div>
    </div>
  );
});
