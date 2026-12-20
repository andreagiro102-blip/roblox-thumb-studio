import React, { useEffect, useState } from 'react';
import {
  Columns2,
  Eye,
  Monitor,
  Moon,
  Save,
  Smartphone,
  Sun,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';

export function CompareDiscoverModal({
  open,
  onClose,
  scene,
  audit,
  projects = [],
  captureCurrentPreview,
  onSaveVariant,
  onLoadVariant,
}) {
  const [tab, setTab] = useState('discover'); // 'discover' | 'ab'
  const [currentUrl, setCurrentUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [robloxTheme, setRobloxTheme] = useState('dark'); // 'dark' | 'light'
  const [squintTest, setSquintTest] = useState(false);
  const [grayscaleTest, setGrayscaleTest] = useState(false);
  const [compareId, setCompareId] = useState('');
  const [splitPct, setSplitPct] = useState(50);

  const variantsWithThumb = projects.filter((p) => Boolean(p.previewDataUrl));

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    Promise.resolve(captureCurrentPreview?.())
      .then((url) => {
        if (alive && url) setCurrentUrl(url);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [open, captureCurrentPreview]);

  useEffect(() => {
    if (variantsWithThumb.length > 0 && !variantsWithThumb.some((v) => v.id === compareId)) {
      setCompareId(variantsWithThumb[0].id);
    }
  }, [variantsWithThumb, compareId]);

  if (!open) return null;

  const selectedVariant = variantsWithThumb.find((v) => v.id === compareId) || null;
  const previewFilters = [];
  if (squintTest) previewFilters.push('blur(5.5px)');
  if (grayscaleTest) previewFilters.push('grayscale(100%) contrast(1.08)');
  const blurStyle = previewFilters.length ? { filter: previewFilters.join(' ') } : undefined;

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="compare-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head" style={{ flexWrap: 'nowrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <span style={{ fontWeight: 600, fontSize: 12.5, whiteSpace: 'nowrap' }}>Discover Lab & A/B</span>
            <div className="mode-switch" style={{ width: 224, flexShrink: 0 }}>
              <button className={tab === 'discover' ? 'active' : ''} onClick={() => setTab('discover')}>
                <Monitor size={12} /> Discover
              </button>
              <button className={tab === 'ab' ? 'active' : ''} onClick={() => setTab('ab')}>
                <Columns2 size={12} /> A/B ({variantsWithThumb.length})
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <span className="discover-score-pill">
              CTR {audit?.score ?? 0}/100 ({audit?.grade || 'D'})
            </span>
            <button
              className={`btn btn-outline ${squintTest ? 'btn-active' : ''}`}
              style={{ height: 26, fontSize: 11 }}
              onClick={() => setSquintTest((v) => !v)}
              title="Simula uno sguardo rapido (blur 6px): se la silhouette e il titolo restano chiari, la thumbnail funziona su Roblox!"
            >
              <Eye size={12} /> Squint {squintTest ? 'ON' : 'OFF'}
            </button>
            <button
              className={`btn btn-outline ${grayscaleTest ? 'btn-active' : ''}`}
              style={{ height: 26, fontSize: 11 }}
              onClick={() => setGrayscaleTest((v) => !v)}
              title="Test Contrasto Valori in Scala di Grigi: controlla che soggetto e titolo stacchino bene dallo sfondo!"
            >
              B&W {grayscaleTest ? 'ON' : 'OFF'}
            </button>
            <button className="icon-btn" onClick={onClose} title="Chiudi">
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="compare-body">
          {tab === 'discover' ? (
            <div className="discover-lab-wrap">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Verifica come spicca la tua thumbnail tra i competitor su Roblox Desktop e Mobile.
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    className={`btn btn-outline ${robloxTheme === 'dark' ? 'btn-active' : ''}`}
                    style={{ height: 24, fontSize: 11 }}
                    onClick={() => setRobloxTheme('dark')}
                  >
                    <Moon size={11} /> Dark
                  </button>
                  <button
                    className={`btn btn-outline ${robloxTheme === 'light' ? 'btn-active' : ''}`}
                    style={{ height: 24, fontSize: 11 }}
                    onClick={() => setRobloxTheme('light')}
                  >
                    <Sun size={11} /> Light
                  </button>
                </div>
              </div>

              {/* Realistic Roblox Discover Shelf */}
              <div className={`roblox-shelf ${robloxTheme}`}>
                <div className="roblox-shelf-title">Popular Experiences · Desktop Grid</div>
                <div className="roblox-shelf-grid">
                  {/* Competitor Left */}
                  <div className="roblox-card">
                    <div className="roblox-card-thumb mock-a" style={blurStyle} />
                    <div className="roblox-card-title">Anime Defense X</div>
                    <div className="roblox-card-meta">
                      <span><ThumbsUp size={10} /> 91%</span>
                      <span><Users size={10} /> 18.4K</span>
                    </div>
                  </div>

                  {/* YOUR THUMBNAIL (Center Highlight) */}
                  <div className="roblox-card yours">
                    <div
                      className="roblox-card-thumb"
                      style={{ aspectRatio: `${scene.width} / ${scene.height}` }}
                    >
                      {loading ? (
                        <div className="discover-loading">Rendering...</div>
                      ) : currentUrl ? (
                        <img src={currentUrl} alt={scene.name} style={blurStyle} />
                      ) : (
                        <div className="discover-loading">Canvas vuoto</div>
                      )}
                      <span className="yours-pill">TUA THUMBNAIL</span>
                    </div>
                    <div className="roblox-card-title">{scene.name || 'Nuova Thumbnail'}</div>
                    <div className="roblox-card-meta">
                      <span><ThumbsUp size={10} /> 97%</span>
                      <span><Users size={10} /> 34.2K</span>
                    </div>
                  </div>

                  {/* Competitor Right */}
                  <div className="roblox-card">
                    <div className="roblox-card-thumb mock-b" style={blurStyle} />
                    <div className="roblox-card-title">Super Pet Tycoon</div>
                    <div className="roblox-card-meta">
                      <span><ThumbsUp size={10} /> 88%</span>
                      <span><Users size={10} /> 9.7K</span>
                    </div>
                  </div>
                </div>

                {/* Mobile Small Card Strip */}
                <div className="roblox-mobile-strip">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600 }}>
                    <Smartphone size={12} /> Mobile Home Feed (Scala Reale 145px)
                  </div>
                  <div className="roblox-mobile-row">
                    <div className="roblox-mobile-card">
                      <div className="roblox-mobile-img">
                        {currentUrl ? (
                          <img src={currentUrl} alt="Mobile preview" style={blurStyle} />
                        ) : (
                          <div className="discover-loading" style={{ fontSize: 9 }}>...</div>
                        )}
                      </div>
                      <div className="roblox-mobile-name">{scene.name || 'Thumbnail'}</div>
                    </div>
                    <div className="roblox-mobile-tip">
                      <strong>Regola CTR 0.5 secondi:</strong> se con <em>Squint Test ON</em> riconosci
                      subito il soggetto, il contrasto e le 2-4 parole chiave anche nella card mobile da
                      145px, la thumbnail è pronta per Roblox Discover.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="ab-wrap">
              <div className="ab-toolbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    <strong>Sinistra (A):</strong> Canvas Corrente
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>vs</span>
                  <select
                    className="field-select"
                    value={compareId}
                    onChange={(e) => setCompareId(e.target.value)}
                    disabled={variantsWithThumb.length === 0}
                  >
                    {variantsWithThumb.length === 0 ? (
                      <option value="">Nessuna variante salvata</option>
                    ) : (
                      variantsWithThumb.map((v) => (
                        <option key={v.id} value={v.id}>
                          Destra (B): {v.name} ({v.width}×{v.height})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-outline"
                    style={{ height: 26, fontSize: 11 }}
                    onClick={() => onSaveVariant?.()}
                  >
                    <Save size={12} /> Salva Corrente come Variante
                  </button>
                  {selectedVariant && (
                    <button
                      className="btn btn-blue"
                      style={{ height: 26, fontSize: 11 }}
                      onClick={() => {
                        onLoadVariant?.(selectedVariant.id);
                        onClose?.();
                      }}
                    >
                      Usa Variante B
                    </button>
                  )}
                </div>
              </div>

              {selectedVariant && currentUrl ? (
                <div className="ab-stage-wrap">
                  <div className="ab-stage" style={{ aspectRatio: `${scene.width} / ${scene.height}` }}>
                    {/* Right image (Variant B) */}
                    <img
                      src={selectedVariant.previewDataUrl}
                      alt={selectedVariant.name}
                      className="ab-img"
                      style={blurStyle}
                    />
                    {/* Left image (Current A) clipped by splitPct */}
                    <div className="ab-clip-a" style={{ width: `${splitPct}%` }}>
                      <img
                        src={currentUrl}
                        alt="Current A"
                        className="ab-img"
                        style={{
                          width: `${10000 / Math.max(1, splitPct)}%`,
                          maxWidth: 'none',
                          ...blurStyle,
                        }}
                      />
                    </div>
                    <div className="ab-divider" style={{ left: `${splitPct}%` }}>
                      <div className="ab-handle">↔</div>
                    </div>
                    <span className="ab-tag left">A · {scene.name}</span>
                    <span className="ab-tag right">B · {selectedVariant.name}</span>
                  </div>

                  <div className="ab-slider-row">
                    <span>A (Corrente)</span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={splitPct}
                      onChange={(e) => setSplitPct(Number(e.target.value))}
                    />
                    <span>B ({selectedVariant.name})</span>
                  </div>
                </div>
              ) : (
                <div className="ab-empty">
                  Salva almeno una variante (click su <strong>Salva Corrente come Variante</strong> o
                  nella tab <strong>Assets → Progetti & Varianti A/B</strong>) per confrontare due
                  thumbnail con lo slider A/B in tempo reale.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
