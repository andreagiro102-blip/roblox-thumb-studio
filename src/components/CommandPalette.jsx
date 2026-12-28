import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Command,
  Cuboid,
  Download,
  Eye,
  FilePlus2,
  Gem,
  Grid,
  Mountain,
  Package,
  Palette,
  PawPrint,
  Save,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  COLOR_GRADE_PRESETS,
  ICONIC_ROBLOX_ASSETS,
  PRESETS,
} from '../engine/sceneSchema';
import { CREATURE_TYPES, WORLD_TYPES } from '../../shared/worldCatalog.js';

/** "citta" finds "Città" too. */
const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function CommandPalette({
  open,
  onClose,
  onQuickCompose,
  onAddLayer,
  onResizeScene,
  onUpdateScene,
  onAutoFix,
  onNewBlank,
  onSaveProject,
  onOpenDiscoverCompare,
  onToggleSafeZones,
  onToggleCode,
  onExportPng,
  onExportKit,
  onExportBundle,
  onImportBundle,
}) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo(() => {
    const list = [
      // Core Studio Actions
      {
        id: 'act-autofix',
        group: 'Azioni Studio',
        label: 'Correggi i difetti di composizione',
        sub: 'Corregge automaticamente z-order, margini e collisioni',
        icon: Wand2,
        run: () => onAutoFix?.(),
      },
      {
        id: 'act-compare',
        group: 'Azioni Studio',
        label: 'Anteprima su Roblox e confronto',
        sub: 'Test Desktop, Mobile, Squint Blur e Split-Curtain A/B',
        icon: Eye,
        run: () => onOpenDiscoverCompare?.(),
      },
      {
        id: 'act-save',
        group: 'Azioni Studio',
        label: 'Salva una copia del progetto',
        sub: 'Salva la scena corrente nella libreria progetti',
        icon: Save,
        run: () => onSaveProject?.(),
      },
      {
        id: 'act-export-png',
        group: 'Export & File',
        label: 'Esporta PNG',
        sub: 'Scarica la thumbnail corrente in PNG',
        icon: Download,
        run: () => onExportPng?.(),
      },
      {
        id: 'act-export-kit',
        group: 'Export & File',
        label: 'Esporta Kit Roblox (16:9 + Icon 1:1 + 720p)',
        sub: 'Genera e scarica automaticamente tutti e 3 i formati Roblox',
        icon: Package,
        run: () => onExportKit?.(),
      },
      {
        id: 'act-export-json',
        group: 'Export & File',
        label: 'Esporta Progetto (.bloxthumb.json)',
        sub: 'Salva il sorgente completo condivisibile su GitHub',
        icon: Download,
        run: () => onExportBundle?.(),
      },
      {
        id: 'act-import-json',
        group: 'Export & File',
        label: 'Importa Progetto (.bloxthumb.json)',
        sub: 'Carica un file scena salvato da disco',
        icon: FilePlus2,
        run: () => onImportBundle?.(),
      },
      {
        id: 'act-blank',
        group: 'Azioni Studio',
        label: 'Nuova tela vuota',
        sub: 'Pulisce la scena corrente',
        icon: FilePlus2,
        run: () => onNewBlank?.(),
      },
      {
        id: 'act-safezones',
        group: 'Vista',
        label: 'Mostra o nascondi le zone coperte da Roblox',
        sub: 'Griglia terzi e angoli UI Discover',
        icon: Grid,
        run: () => onToggleSafeZones?.(),
      },
      {
        id: 'act-code',
        group: 'Vista',
        label: 'Apri o chiudi il JSON della scena',
        sub: 'Modifica direttamente il sorgente Scene v2',
        icon: Command,
        run: () => onToggleCode?.(),
      },

      {
        id: 'act-add-text',
        group: 'Aggiungi Layer',
        label: '+ Titolo',
        sub: 'Tipografia 3D estrusa con gradienti e bordi',
        icon: Sparkles,
        run: () => onAddLayer?.('text', { name: '3D Title', text: 'NEW UPDATE' }),
      },
      {
        id: 'act-add-badge',
        group: 'Aggiungi Layer',
        label: '+ Etichetta',
        sub: 'Per esempio UPDATE 15',
        icon: Sparkles,
        run: () => onAddLayer?.('badge', { name: 'Update Badge', text: 'UPDATE 15' }),
      },
      {
        id: 'act-add-model3d',
        group: 'Aggiungi Layer',
        label: '+ Modello 3D Esterno (.GLB / .OBJ)',
        sub: 'Importa da Roblox Studio o Blender',
        icon: Cuboid,
        run: () => onAddLayer?.('model3d', { name: '3D Model (.GLB/.OBJ)' }),
      },
    ];

    for (const w of WORLD_TYPES) {
      list.push({
        id: `world-${w.id}`,
        group: 'Mondi 3D',
        words: w.keywords,
        label: `+ Mondo: ${w.label}`,
        sub: 'Sfondo 3D generato, con il posto per il personaggio',
        icon: Mountain,
        run: () => onAddLayer?.('world3d', { world: w.id, name: `Mondo · ${w.label}` }),
      });
    }
    for (const c of CREATURE_TYPES) {
      list.push({
        id: `creature-${c.id}`,
        group: 'Creature 3D',
        words: c.keywords,
        label: `+ Creatura: ${c.label}`,
        sub: c.vehicle ? 'Da mettere accanto al personaggio' : c.scary ? 'Per copertine horror' : 'Animale, compagno o boss',
        icon: PawPrint,
        run: () => onAddLayer?.('creature3d', { creature: c.id }),
      });
    }

    // Iconic Roblox Catalog UGC Assets
    for (const a of ICONIC_ROBLOX_ASSETS) {
      list.push({
        id: `asset-${a.id}`,
        group: 'Catalogo Roblox UGC',
        label: `+ ${a.label}`,
        sub: `Asset ID #${a.id}`,
        icon: Gem,
        run: () =>
          onAddLayer?.('image', {
            name: a.label,
            robloxAssetId: a.id,
            robloxUser: '',
            robloxGameId: '',
            src: '',
            rimLightColor: '#facc15',
            rimLightSize: 22,
          }),
      });
    }

    // Formats
    for (const f of PRESETS) {
      list.push({
        id: `fmt-${f.id}`,
        group: 'Formato Canvas (Smart Reflow)',
        label: `Formato: ${f.label} (${f.shortLabel})`,
        sub: 'Adatta automaticamente tutti i layer',
        icon: Grid,
        run: () => onResizeScene?.(f.width, f.height, `${f.shortLabel} · ${f.label}`),
      });
    }

    // Color Grades
    for (const g of COLOR_GRADE_PRESETS) {
      list.push({
        id: `grade-${g.id}`,
        group: 'Color Grading Globale',
        label: `Look: ${g.label}`,
        sub: `Contrasto ${g.contrast} · Saturazione ${g.saturate}`,
        icon: Palette,
        run: () =>
          onUpdateScene?.({
            colorGrade: {
              preset: g.id,
              contrast: g.contrast,
              saturate: g.saturate,
              brightness: g.brightness,
              warmth: g.warmth,
              vignette: g.vignette,
            },
          }),
      });
    }

    return list;
  }, [
    onAutoFix,
    onOpenDiscoverCompare,
    onSaveProject,
    onExportPng,
    onExportKit,
    onExportBundle,
    onImportBundle,
    onNewBlank,
    onToggleSafeZones,
    onToggleCode,
    onQuickCompose,
    onAddLayer,
    onResizeScene,
    onUpdateScene,
  ]);

  const filtered = useMemo(() => {
    const q = plain(query.trim());
    if (!q) return items.slice(0, 18);
    return items
      .filter(
        (it) =>
          plain(it.label).includes(q) ||
          plain(it.sub).includes(q) ||
          plain(it.group).includes(q) ||
          it.words?.some((w) => plain(w).startsWith(q))
      )
      // What is called that comes before what only has to do with it
      .sort((a, b) => plain(b.label).includes(q) - plain(a.label).includes(q));
  }, [items, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const exec = (item) => {
    if (!item) return;
    onClose?.();
    item.run?.();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="cmd-palette"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onClose?.();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((i) => Math.max(0, i - 1));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            exec(filtered[activeIdx]);
          }
        }}
      >
        <div className="cmd-input-row">
          <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca comandi, mondi, creature, oggetti Roblox, formati..."
          />
          <kbd className="cmd-kbd">ESC</kbd>
        </div>

        <div className="cmd-list">
          {filtered.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
              Nessun comando trovato per "{query}"
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon || Command;
              return (
                <button
                  key={item.id}
                  className={`cmd-row ${idx === activeIdx ? 'active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => exec(item)}
                >
                  <Icon size={13} style={{ flexShrink: 0, opacity: 0.8 }} />
                  <div className="cmd-row-body">
                    <span className="cmd-row-title">{item.label}</span>
                    <span className="cmd-row-sub">{item.sub}</span>
                  </div>
                  <span className="cmd-row-group">{item.group}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
