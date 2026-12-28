import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ClipboardCopy,
  Code2,
  Command,
  Cpu,
  Download,
  Eye,
  FileJson,
  FilePlus2,
  MoreHorizontal,
  Package,
  Redo2,
  Save,
  Settings,
  Sparkles,
  Undo2,
  Upload,
  Wand2,
  Wrench,
} from 'lucide-react';
import { PRESETS } from '../engine/sceneSchema';

/** Button with a dropdown that closes on outside click, on Escape and after a choice. */
function MenuButton({ className = '', label, title, items, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className="export-dropdown-wrap" ref={ref}>
      {children}
      <button
        className={`btn ${className} ${open ? 'btn-active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        title={title}
        aria-label={title}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {label}
      </button>
      {open && (
        <div className="export-menu-popover" role="menu">
          {items.map((item, i) =>
            item === '-' ? (
              <div key={`sep-${i}`} className="context-sep" />
            ) : (
              <button
                key={item.label}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
              >
                {item.icon} <span style={{ flex: 1 }}>{item.label}</span>
                {item.hint && <span className="menu-hint">{item.hint}</span>}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Top bar: project on the left, the three creative actions in the middle, export on the right.
 * View controls live under the canvas; rarely used and technical entries live in "Altro".
 */
export function TopBar({
  scene,
  audit,
  auditOpen,
  bridgeOnline,
  aiSummary,
  canUndo,
  canRedo,
  exporting,
  onNew,
  onSave,
  onResize,
  onUndo,
  onRedo,
  onPolish,
  onVariations,
  onPreview,
  onToggleAudit,
  onOpenPalette,
  onToggleJson,
  onOpenAgents,
  onOpenSettings,
  onExport,
  onCopyPng,
  onExportKit,
  onExportBundle,
  onImportBundle,
}) {
  const empty = scene.layers.length === 0;
  const activePresetId = PRESETS.find((p) => p.width === scene.width && p.height === scene.height)?.id || 'custom';
  const toFix = audit.issues.filter((i) => i.severity !== 'info').length;
  const auditColor = empty ? 'var(--text-muted)' : toFix === 0 ? '#4ade80' : audit.readyForExport ? '#f59e0b' : '#f87171';

  return (
    <header className="topbar">
      <div className="topbar-section">
        <div className="app-brand">
          <div className="brand-mark">B</div>
          <span className="brand-name">BloxThumb</span>
        </div>
        <button className="btn btn-outline" onClick={onNew} title="Inizia da una tela vuota">
          <FilePlus2 size={13} /> Nuovo
        </button>
        <button className="btn btn-outline" onClick={onSave} title="Salva una copia del progetto">
          <Save size={13} /> <span className="hide-narrow">Salva</span>
        </button>
        <select
          className="field-select format-select"
          value={activePresetId}
          onChange={(e) => {
            const p = PRESETS.find((x) => x.id === e.target.value);
            if (p) onResize(p.width, p.height, `${p.shortLabel} · ${p.label}`);
          }}
          title={`Formato ${scene.width}×${scene.height}. Se lo cambi, i livelli si adattano da soli`}
          aria-label="Formato"
        >
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
          {activePresetId === 'custom' && (
            <option value="custom">
              Personalizzato · {scene.width}×{scene.height}
            </option>
          )}
        </select>
        <button className="icon-btn" disabled={!canUndo} onClick={onUndo} title="Annulla (Ctrl+Z)" aria-label="Annulla">
          <Undo2 size={14} />
        </button>
        <button className="icon-btn" disabled={!canRedo} onClick={onRedo} title="Ripristina (Ctrl+Shift+Z)" aria-label="Ripristina">
          <Redo2 size={14} />
        </button>
      </div>

      <div className="topbar-section">
        <button className="btn btn-outline" disabled={empty} onClick={onPolish} title="Accorda luci, contorni e colori di tutti i livelli">
          <Wand2 size={13} style={{ color: '#60a5fa' }} /> <span className="hide-tight">Migliora</span>
        </button>
        <button className="btn btn-outline" disabled={empty} onClick={onVariations} title="Crea 4 varianti da confrontare">
          <Sparkles size={13} style={{ color: '#c084fc' }} /> <span className="hide-tight">Varianti</span>
        </button>
        <button className="btn btn-outline" onClick={onPreview} title="Guarda la copertina come appare nella pagina Discover di Roblox">
          <Eye size={13} /> <span className="hide-tight">Anteprima</span>
        </button>
        <button
          className={`btn btn-outline ${auditOpen ? 'btn-active' : ''}`}
          onClick={onToggleAudit}
          title="Cerca tagli, testi poco leggibili e sovrapposizioni"
        >
          {toFix === 0 ? <CheckCircle2 size={13} color={auditColor} /> : <Wrench size={13} color={auditColor} />}
          <span style={{ color: auditColor, fontWeight: 600 }}>
            {empty ? 'Controllo' : toFix === 0 ? 'Tutto ok' : `${toFix} da sistemare`}
          </span>
        </button>
      </div>

      <div className="topbar-section">
        <MenuButton
          className="btn-outline"
          title="Altri comandi"
          label={
            <>
              <MoreHorizontal size={14} /> <span className="hide-narrow">Altro</span>
            </>
          }
          items={[
            { label: 'Cerca un comando', hint: 'Ctrl+K', icon: <Command size={12} />, onClick: onOpenPalette },
            '-',
            { label: 'Agenti AI (MCP / CLI)', hint: bridgeOnline ? 'attivo' : 'offline', icon: <Cpu size={12} />, onClick: onOpenAgents },
            { label: 'Impostazioni AI', hint: aiSummary, icon: <Settings size={12} />, onClick: onOpenSettings },
            { label: 'Modifica JSON della scena', icon: <Code2 size={12} />, onClick: onToggleJson },
            '-',
            { label: 'Esporta progetto (.bloxthumb.json)', icon: <FileJson size={12} />, onClick: onExportBundle },
            { label: 'Importa progetto', icon: <Upload size={12} />, onClick: onImportBundle },
          ]}
        />
        <MenuButton
          className="btn-primary export-caret-btn"
          title="Altri formati di esportazione"
          label={<ChevronDown size={13} />}
          items={[
            { label: 'PNG', hint: `${scene.width}×${scene.height}`, icon: <Download size={12} />, onClick: () => onExport('png', 1) },
            { label: 'PNG doppia risoluzione', hint: `${scene.width * 2}×${scene.height * 2}`, icon: <Sparkles size={12} />, onClick: () => onExport('png', 2) },
            { label: 'WebP', hint: 'leggero', icon: <Download size={12} />, onClick: () => onExport('webp', 1) },
            { label: 'JPG', hint: 'leggero', icon: <Download size={12} />, onClick: () => onExport('jpg', 1) },
            { label: 'Copia negli appunti', icon: <ClipboardCopy size={12} />, onClick: onCopyPng },
            '-',
            { label: 'Kit Roblox', hint: 'copertina + icona + 720p', icon: <Package size={12} />, onClick: onExportKit },
          ]}
        >
          <button className="btn btn-primary" disabled={exporting} onClick={() => onExport('png')} title="Esporta il PNG a risoluzione nativa">
            <Download size={13} /> {exporting ? 'Esporto…' : 'Esporta'}
          </button>
        </MenuButton>
      </div>
    </header>
  );
}
