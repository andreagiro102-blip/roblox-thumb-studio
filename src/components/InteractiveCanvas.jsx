import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { toJpeg, toPng } from 'html-to-image';
import { RotateCw, ThumbsUp, Users, X } from 'lucide-react';
import { LayerRenderer } from '../engine/LayerRenderer';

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

export const InteractiveCanvas = forwardRef(function InteractiveCanvas(
  {
    scene,
    selectedId,
    onSelect,
    onUpdateLayer,
    onCommitHistory,
    onDropImageFile,
    bridgeUrl,
    zoomMode,
    customZoom,
    onZoomChange,
    showSafeZones,
    snapEnabled,
    showDiscoverPreview,
    onCloseDiscoverPreview,
  },
  ref
) {
  const viewportRef = useRef(null);
  const stageRef = useRef(null);
  const [fitScale, setFitScale] = useState(0.5);
  const [editingTextId, setEditingTextId] = useState(null);
  const [snapLines, setSnapLines] = useState({ x: null, y: null });
  const [dragHud, setDragHud] = useState(null);
  const [isDragOverFile, setIsDragOverFile] = useState(false);
  const [discoverThumbUrl, setDiscoverThumbUrl] = useState(null);

  const scale = zoomMode === 'fit' ? fitScale : customZoom;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const calc = () => {
      const pad = 64;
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

  // Clear inline text edit when selecting another layer
  useEffect(() => {
    if (editingTextId && editingTextId !== selectedId) {
      setEditingTextId(null);
    }
  }, [selectedId, editingTextId]);

  const refreshDiscoverPreview = useCallback(async () => {
    if (!stageRef.current) return;
    try {
      const url = await toJpeg(stageRef.current, {
        width: scene.width,
        height: scene.height,
        pixelRatio: 0.28,
        quality: 0.8,
        cacheBust: false,
      });
      setDiscoverThumbUrl(url);
    } catch {
      // ignore transient errors
    }
  }, [scene.width, scene.height]);

  useEffect(() => {
    if (!showDiscoverPreview) return;
    const t = setTimeout(refreshDiscoverPreview, 280);
    return () => clearTimeout(t);
  }, [showDiscoverPreview, scene, refreshDiscoverPreview]);

  useImperativeHandle(ref, () => ({
    async exportImage(format = 'png') {
      if (!stageRef.current) throw new Error('Stage non pronto');
      const opts = {
        width: scene.width,
        height: scene.height,
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: scene.background?.color || '#090b12',
      };
      if (format === 'jpg' || format === 'jpeg') {
        return await toJpeg(stageRef.current, { ...opts, quality: 0.95 });
      }
      return await toPng(stageRef.current, opts);
    },
    async capturePreviewDataUrl() {
      if (!stageRef.current) return null;
      try {
        return await toPng(stageRef.current, {
          width: scene.width,
          height: scene.height,
          pixelRatio: scene.width > 1200 ? 0.5 : 0.75,
          cacheBust: false,
        });
      } catch {
        return null;
      }
    },
  }));

  const selectedLayer = scene.layers.find((l) => l.id === selectedId) || null;

  // ---- Drag to Move ----
  const startMove = (e, layer) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelect(layer.id);
    if (layer.locked || editingTextId === layer.id) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = layer.x;
    const origY = layer.y;
    let moved = false;

    const snapTargetsX = [0, 96, scene.width / 2, scene.width - 96, scene.width];
    const snapTargetsY = [0, 96, scene.height / 2, scene.height - 96, scene.height];
    const threshold = 10 / Math.max(0.25, scale);

    const onMove = (ev) => {
      const dx = (ev.clientX - startClientX) / scale;
      const dy = (ev.clientY - startClientY) / scale;
      if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) moved = true;

      let nextX = Math.round(origX + dx);
      let nextY = Math.round(origY + dy);
      let guideX = null;
      let guideY = null;

      if (snapEnabled && !ev.altKey) {
        const cx = nextX + layer.width / 2;
        const cy = nextY + layer.height / 2;
        for (const tx of snapTargetsX) {
          if (Math.abs(cx - tx) < threshold) {
            nextX = Math.round(tx - layer.width / 2);
            guideX = tx;
            break;
          }
          if (Math.abs(nextX - tx) < threshold) {
            nextX = Math.round(tx);
            guideX = tx;
            break;
          }
          if (Math.abs(nextX + layer.width - tx) < threshold) {
            nextX = Math.round(tx - layer.width);
            guideX = tx;
            break;
          }
        }
        for (const ty of snapTargetsY) {
          if (Math.abs(cy - ty) < threshold) {
            nextY = Math.round(ty - layer.height / 2);
            guideY = ty;
            break;
          }
          if (Math.abs(nextY - ty) < threshold) {
            nextY = Math.round(ty);
            guideY = ty;
            break;
          }
          if (Math.abs(nextY + layer.height - ty) < threshold) {
            nextY = Math.round(ty - layer.height);
            guideY = ty;
            break;
          }
        }
      }

      setSnapLines({ x: guideX, y: guideY });
      setDragHud(`X ${nextX}  Y ${nextY}`);
      onUpdateLayer(layer.id, { x: nextX, y: nextY }, false);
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

      // Preserve aspect on Shift (or by default for corner drags on images/text)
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

      // Proportionally scale text/badge font size on corner resize like Figma/Canva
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

  // Ctrl+Wheel Zoom
  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const next = Math.min(1.6, Math.max(0.18, scale + (e.deltaY < 0 ? 0.08 : -0.08)));
    onZoomChange?.(Number(next.toFixed(2)));
  };

  // Drag & Drop PNG/JPG onto Canvas
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onDropImageFile?.(file);
    }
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
      onPointerDown={() => onSelect(null)}
      onWheel={handleWheel}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOverFile(true);
      }}
      onDragLeave={() => setIsDragOverFile(false)}
      onDrop={handleDrop}
    >
      <div
        className="stage-shell"
        style={{ width: scaledW, height: scaledH }}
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
          {scene.layers.map((layer) => {
            if (!layer.visible) return null;
            const isPassThroughVfx =
              layer.type === 'vfx' &&
              layer.id !== selectedId &&
              layer.width >= scene.width * 0.75 &&
              layer.height >= scene.height * 0.75;
            const isInteractive = !layer.locked && !isPassThroughVfx;
            return (
              <div
                key={layer.id}
                data-layer-id={layer.id}
                onPointerDown={(e) => {
                  if (!isInteractive) return;
                  startMove(e, layer);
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
        </div>

        {/* Non-Exported Interactive UI Overlay (Snap Guides, Safe Zones, Selection Box & Handles) */}
        <div className="stage-overlay-layer">
          {showSafeZones && (
            <div className="safezone-overlay">
              <div className="safezone-grid" />
              <div className="safezone-border" />
              <span className="safezone-tag safezone-bl">Roblox UI</span>
              <span className="safezone-tag safezone-br">Badge / Rating</span>
            </div>
          )}

          {snapLines.x !== null && (
            <div
              className="snap-guide-v"
              style={{ left: Math.round(snapLines.x * scale) }}
            />
          )}
          {snapLines.y !== null && (
            <div
              className="snap-guide-h"
              style={{ top: Math.round(snapLines.y * scale) }}
            />
          )}

          {selectedLayer && selectedLayer.visible && (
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
            >
              <div className="selection-label">
                {selectedLayer.name}
                {dragHud ? ` · ${dragHud}` : ''}
              </div>

              {!selectedLayer.locked && (
                <>
                  {/* Rotation Stem + Handle */}
                  <div
                    className="rotate-handle"
                    onPointerDown={(e) => startRotate(e, selectedLayer)}
                    title="Trascina per ruotare (Shift = scatti da 15°)"
                  >
                    <RotateCw size={10} />
                  </div>

                  {/* 8 Resize Handles */}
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
          )}
        </div>
      </div>

      {/* Bottom Canvas Status Pill */}
      <div className="canvas-hud-bar">
        <span>
          <strong>{scene.width}×{scene.height}</strong>
        </span>
        <span className="sep">·</span>
        <span>{Math.round(scale * 100)}%</span>
        <span className="sep">·</span>
        <span>{scene.layers.length} layers</span>
        <span className="sep">·</span>
        <span>Trascina PNG sul canvas per importare</span>
      </div>

      {/* Optional Roblox Discover Card Preview */}
      {showDiscoverPreview && (
        <div className="discover-card-float">
          <div className="discover-card-head">
            <span>Roblox Discover Preview</span>
            <button
              className="icon-btn"
              onClick={onCloseDiscoverPreview}
              title="Chiudi"
            >
              <X size={13} />
            </button>
          </div>
          <div
            className="discover-card-img"
            style={{ aspectRatio: `${scene.width} / ${scene.height}` }}
          >
            {discoverThumbUrl ? (
              <img src={discoverThumbUrl} alt="Feed preview" />
            ) : (
              <div className="discover-loading">Rendering...</div>
            )}
          </div>
          <div className="discover-card-name">{scene.name}</div>
          <div className="discover-card-meta">
            <span>
              <ThumbsUp size={11} /> 96%
            </span>
            <span>
              <Users size={11} /> 24.8K
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
