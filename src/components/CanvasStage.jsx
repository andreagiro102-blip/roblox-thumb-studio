import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toJpeg, toPng } from 'html-to-image';
import { AlertTriangle, Sparkles, ThumbsUp, Users, X } from 'lucide-react';
import { buildStageDocument } from '../engine/rbxRuntime';

export const CanvasStage = forwardRef(function CanvasStage(
  {
    code,
    preset,
    bridgeUrl,
    showSafeZones,
    showDiscoverPreview,
    onCloseDiscoverPreview,
    onAskAiFix,
  },
  ref
) {
  const wrapperRef = useRef(null);
  const iframeRef = useRef(null);
  const [scale, setScale] = useState(0.5);
  const [runtimeError, setRuntimeError] = useState(null);
  const [discoverThumbUrl, setDiscoverThumbUrl] = useState(null);

  const srcDoc = useMemo(
    () =>
      buildStageDocument({
        code,
        width: preset.width,
        height: preset.height,
        bridgeUrl,
      }),
    [code, preset.width, preset.height, bridgeUrl]
  );

  useEffect(() => {
    setRuntimeError(null);
  }, [code, preset.id]);

  // Auto-scale fixed-resolution stage to fit workspace cleanly
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const compute = () => {
      const pad = 44;
      const availW = Math.max(200, el.clientWidth - pad);
      const availH = Math.max(180, el.clientHeight - pad);
      const next = Math.min(availW / preset.width, availH / preset.height, 1);
      setScale(next);
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [preset.width, preset.height]);

  // Listen for iframe runtime errors & render completion
  useEffect(() => {
    const onMessage = (evt) => {
      if (!evt.data || typeof evt.data !== 'object') return;
      if (evt.data.type === 'bloxthumb:runtime-error') {
        setRuntimeError(evt.data.message);
      } else if (evt.data.type === 'bloxthumb:rendered') {
        if (showDiscoverPreview) {
          refreshDiscoverSnapshot();
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [showDiscoverPreview]);

  const getStageNode = () => {
    const doc = iframeRef.current?.contentDocument;
    return doc?.getElementById('stage') || null;
  };

  const refreshDiscoverSnapshot = async () => {
    const node = getStageNode();
    if (!node) return;
    try {
      const url = await toJpeg(node, {
        width: preset.width,
        height: preset.height,
        pixelRatio: 0.32,
        quality: 0.78,
        cacheBust: false,
      });
      setDiscoverThumbUrl(url);
    } catch {
      // ignore if iframe is still reloading
    }
  };

  useEffect(() => {
    if (!showDiscoverPreview) return;
    const t = setTimeout(refreshDiscoverSnapshot, 450);
    return () => clearTimeout(t);
  }, [showDiscoverPreview, srcDoc]);

  useImperativeHandle(ref, () => ({
    async exportImage(format = 'png') {
      const node = getStageNode();
      if (!node) throw new Error('Canvas stage non ancora pronto');
      const opts = {
        width: preset.width,
        height: preset.height,
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: '#090b10',
      };
      if (format === 'jpeg' || format === 'jpg') {
        return await toJpeg(node, { ...opts, quality: 0.94 });
      }
      return await toPng(node, opts);
    },
    async capturePreviewDataUrl() {
      const node = getStageNode();
      if (!node) return null;
      try {
        return await toPng(node, {
          width: preset.width,
          height: preset.height,
          pixelRatio: preset.width > 1200 ? 0.5 : 0.75,
          cacheBust: false,
          backgroundColor: '#090b10',
        });
      } catch {
        return null;
      }
    },
  }));

  const scaledW = Math.round(preset.width * scale);
  const scaledH = Math.round(preset.height * scale);

  return (
    <div ref={wrapperRef} className="canvas-wrapper">
      {runtimeError && (
        <div className="error-toast">
          <AlertTriangle size={16} />
          <span style={{ flex: 1 }}>Errore runtime: {runtimeError}</span>
          <button
            className="btn btn-gold"
            style={{ height: 26, fontSize: 11.5, padding: '0 9px' }}
            onClick={() => onAskAiFix?.(runtimeError)}
          >
            <Sparkles size={12} /> Fix con AI
          </button>
        </div>
      )}

      <div
        className="stage-frame-outer"
        style={{ width: scaledW, height: scaledH }}
      >
        <iframe
          ref={iframeRef}
          title="Roblox Thumbnail Stage"
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-same-origin"
          className="stage-iframe"
          style={{
            width: preset.width,
            height: preset.height,
            transform: `scale(${scale})`,
          }}
        />

        {showSafeZones && (
          <div className="safezone-overlay">
            <div className="safezone-grid" />
            <div className="safezone-border" />
            <div className="safezone-corner safezone-bl">UI Roblox</div>
            <div className="safezone-corner safezone-br">Badge / Rating</div>
          </div>
        )}
      </div>

      <div className="stage-meta-bar">
        <span>
          <strong style={{ color: '#f8fafc' }}>{preset.width}×{preset.height}</strong> px
        </span>
        <span>•</span>
        <span>Zoom {Math.round(scale * 100)}%</span>
        <span>•</span>
        <span>{preset.label}</span>
      </div>

      {showDiscoverPreview && (
        <div className="discover-preview">
          <div className="discover-preview-head">
            <span>Anteprima Roblox Feed</span>
            <button
              className="btn btn-ghost btn-icon"
              style={{ width: 22, height: 22 }}
              onClick={onCloseDiscoverPreview}
              title="Chiudi anteprima"
            >
              <X size={13} />
            </button>
          </div>
          <div
            className="discover-card-thumb"
            style={{ aspectRatio: `${preset.width} / ${preset.height}` }}
          >
            {discoverThumbUrl ? (
              <img
                src={discoverThumbUrl}
                alt="Roblox Feed Preview"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <div
                style={{
                  height: 110,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  color: '#64748b',
                }}
              >
                Rendering...
              </div>
            )}
          </div>
          <div className="discover-card-title">[UPD] My Roblox Experience!</div>
          <div className="discover-card-stats">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <ThumbsUp size={11} /> 95%
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Users size={11} /> 14.2K
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
