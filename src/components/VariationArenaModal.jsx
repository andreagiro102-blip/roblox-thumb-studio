import React, { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, Save, Sparkles, X } from 'lucide-react';
import { generateSceneVariations } from '../engine/sceneSchema';
import { LayerRenderer } from '../engine/LayerRenderer';
import { buildLiveGradeCssFilter } from '../engine/ColorGradingEngine';

function MiniScenePreview({ scene, bridgeUrl }) {
  const aspect = (scene.width || 1920) / (scene.height || 1080);
  const previewW = 420;
  const previewH = Math.round(previewW / aspect);
  const scale = previewW / (scene.width || 1920);
  const gradeFilter = buildLiveGradeCssFilter(scene.colorGrade);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: `${scene.width} / ${scene.height}`,
        overflow: 'hidden',
        borderRadius: 6,
        background: scene.background?.color || '#090b12',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: scene.width,
          height: scene.height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          filter: gradeFilter,
          pointerEvents: 'none',
        }}
      >
        {(scene.layers || []).map((layer) => {
          if (layer.visible === false) return null;
          return (
            <div
              key={layer.id}
              style={{
                position: 'absolute',
                left: layer.x,
                top: layer.y,
                width: layer.width,
                height: layer.height,
                opacity: layer.opacity ?? 1,
                mixBlendMode: layer.blendMode || 'normal',
                transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
                transformOrigin: 'center center',
              }}
            >
              <LayerRenderer layer={layer} bridgeUrl={bridgeUrl} />
            </div>
          );
        })}
        {Number(scene.colorGrade?.vignette || 0) > 0.01 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: `radial-gradient(ellipse at center, transparent 48%, rgba(4,6,14,${Math.min(
                0.9,
                Number(scene.colorGrade.vignette) * 1.1
              )}) 100%)`,
            }}
          />
        )}
      </div>
    </div>
  );
}

export function VariationArenaModal({
  open,
  onClose,
  scene,
  bridgeUrl,
  onApplyVariation,
  onSaveVariation,
}) {
  const [seedBump, setSeedBump] = useState(0);

  const variations = useMemo(() => {
    if (!open || !scene?.layers?.length) return [];
    const shifted = structuredClone(scene);
    if (seedBump > 0) {
      for (const l of shifted.layers) {
        if (l.seed !== undefined) l.seed = Number(l.seed) + seedBump * 17;
      }
    }
    return generateSceneVariations(shifted);
  }, [open, scene, seedBump]);

  useEffect(() => {
    if (!open) setSeedBump(0);
  }, [open]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="variation-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={14} style={{ color: '#60a5fa' }} />
            <span style={{ fontWeight: 600, fontSize: 13 }}>
              4x Variation Arena — Generatore Varianti A/B Istantaneo
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              className="btn btn-outline"
              style={{ height: 26, fontSize: 11 }}
              onClick={() => setSeedBump((n) => n + 1)}
              title="Rigenera particelle e composizioni"
            >
              <RefreshCw size={11} /> Rimescola Seed
            </button>
            <button className="icon-btn" onClick={onClose}>
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="variation-body">
          {variations.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
              Crea o carica una scena sul canvas per generare 4 varianti A/B istantanee.
            </div>
          ) : (
            <div className="variation-grid">
              {variations.map((v) => (
                <div key={v.id} className="variation-card">
                  <MiniScenePreview scene={v.scene} bridgeUrl={bridgeUrl} />
                  <div className="variation-card-foot">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{v.label}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        LUT: {v.scene.colorGrade?.preset} · {v.tag}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        className="btn btn-outline"
                        style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                        onClick={() => onSaveVariation?.(v.scene, v.label)}
                        title="Salva tra le varianti A/B"
                      >
                        <Save size={11} /> Salva
                      </button>
                      <button
                        className="btn btn-primary"
                        style={{ height: 26, fontSize: 11, padding: '0 10px' }}
                        onClick={() => {
                          onApplyVariation?.(v.scene);
                          onClose();
                        }}
                      >
                        <Check size={11} /> Applica
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
