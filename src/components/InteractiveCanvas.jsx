import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { toJpeg, toPng } from 'html-to-image';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  ArrowDown,
  ArrowUp,
  Box,
  Copy,
  FlipHorizontal,
  LayoutGrid,
  Lock,
  RotateCw,
  Sliders,
  ThumbsUp,
  Trash2,
  Type,
  Unlock,
  Upload,
  Users,
  X,
} from 'lucide-react';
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
    onDuplicateLayer,
    onDeleteLayer,
    onMoveLayer,
    onOpenInspector,
    onOpenTemplates,
    onAddQuickLayer,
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
  const emptyUploadRef = useRef(null);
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

  const refreshDiscoverPreview = useCallback(async () => {
    if (!stageRef.current) return;
    try {
      const url = await toJpeg(stageRef.current, {
        width: scene.width,
        height: scene.height,
        pixelRatio: 0.28,
        quality: 0.8,
        cacheBust: false,
        style: { transform: 'scale(1)', transformOrigin: 'top left' },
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
    async exportImage(format = 'png', pixelRatio = 1) {
      if (!stageRef.current) throw new Error('Stage non pronto');
      const opts = {
        width: scene.width,
        height: scene.height,
        pixelRatio,
        cacheBust: false,
        backgroundColor: scene.background?.color || '#090b12',
        style: { transform: 'scale(1)', transformOrigin: 'top left' },
      };
      if (format === 'jpg' || format === 'jpeg') {
        return await toJpeg(stageRef.current, { ...opts, quality: 0.94 });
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
          backgroundColor: scene.background?.color || '#090b12',
          style: { transform: 'scale(1)', transformOrigin: 'top left' },
        });
      } catch {
        return null;
      }
    },
    async renderForAgent(format = 'png', pixelRatio = 0.65) {
      if (!stageRef.current) throw new Error('Canvas stage not mounted');
      const ratio = Math.max(0.25, Math.min(1, Number(pixelRatio) || 0.65));
      const opts = {
        width: scene.width,
        height: scene.height,
        pixelRatio: ratio,
        cacheBust: false,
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
      };
    },
  }));

  const selectedLayer = scene.layers.find((l) => l.id === selectedId) || null;
  const selectedIndex = selectedLayer ? scene.layers.findIndex((l) => l.id === selectedLayer.id) : -1;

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

    const snapTargetsX = [0, Math.round(scene.width * 0.05), scene.width / 2, Math.round(scene.width * 0.95), scene.width];
    const snapTargetsY = [0, Math.round(scene.height * 0.05), scene.height / 2, Math.round(scene.height * 0.95), scene.height];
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
      {/* Floating Contextual Quick-Action Toolbar for fast human polish */}
      {selectedLayer && (
        <div
          className="floating-action-bar"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span className="floating-layer-tag">{selectedLayer.name}</span>
          <div className="divider-v" />
          <button
            className="icon-btn"
            disabled={selectedLayer.locked}
            title="Centra orizzontalmente"
            onClick={() =>
              onUpdateLayer(
                selectedLayer.id,
                { x: Math.round((scene.width - selectedLayer.width) / 2) },
                true
              )
            }
          >
            <AlignCenterHorizontal size={13} />
          </button>
          <button
            className="icon-btn"
            disabled={selectedLayer.locked}
            title="Centra verticalmente"
            onClick={() =>
              onUpdateLayer(
                selectedLayer.id,
                { y: Math.round((scene.height - selectedLayer.height) / 2) },
                true
              )
            }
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
      )}

      <div className="stage-shell" style={{ width: scaledW, height: scaledH }}>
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
            const isFullScreenOverlay =
              (layer.type === 'vfx' || layer.type === 'frame') &&
              layer.id !== selectedId &&
              layer.width >= scene.width * 0.72 &&
              layer.height >= scene.height * 0.72;
            const isInteractive = !layer.locked && !isFullScreenOverlay;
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
              <div className="empty-stage-card">
                <div className="empty-stage-title">
                  Canvas vuoto · {scene.width}×{scene.height}
                </div>
                <div className="empty-stage-sub">
                  Descrivi la thumbnail nella <strong>Chat AI</strong> a destra, collega un agente{' '}
                  <strong>MCP/CLI</strong>, trascina un PNG qui o aggiungi il primo elemento:
                </div>
                <div className="empty-stage-actions">
                  <button
                    className="btn btn-outline"
                    onClick={() => onAddQuickLayer?.('three3d')}
                  >
                    <Box size={13} /> Mondo 3D
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => onAddQuickLayer?.('text')}
                  >
                    <Type size={13} /> Titolo 3D
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => emptyUploadRef.current?.click()}
                  >
                    <Upload size={13} /> Carica PNG
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => onOpenTemplates?.()}
                  >
                    <LayoutGrid size={13} /> Template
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
          )}
        </div>
      </div>

      {/* Bottom Canvas Status Pill */}
      <div className="canvas-hud-bar">
        <span>
          <strong>
            {scene.width}×{scene.height}
          </strong>
        </span>
        <span className="sep">·</span>
        <span>{Math.round(scale * 100)}%</span>
        <span className="sep">·</span>
        <span>{scene.layers.length} layers</span>
        <span className="sep">·</span>
        <span>Doppio click sul testo · Trascina PNG qui</span>
      </div>

      {/* Optional Roblox Discover Card Preview */}
      {showDiscoverPreview && (
        <div className="discover-card-float" onPointerDown={(e) => e.stopPropagation()}>
          <div className="discover-card-head">
            <span>Roblox Discover Preview</span>
            <button className="icon-btn" onClick={onCloseDiscoverPreview} title="Chiudi">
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
