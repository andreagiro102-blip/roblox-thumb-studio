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
  Package,
  Palette,
  Save,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  COLOR_GRADE_PRESETS,
  ICONIC_ROBLOX_ASSETS,
  PRESETS,
  PROP_3D_PRESETS,
  THREE_SCENE_PRESETS,
} from '../engine/sceneSchema';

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
        label: 'CTR Auto-Fix Layout',
        sub: 'Corregge automaticamente z-order, margini e collisioni',
        icon: Wand2,
        run: () => onAutoFix?.(),
      },
      {
        id: 'act-compare',
        group: 'Azioni Studio',
        label: 'Apri Simulatore Discover & Confronto A/B',
        sub: 'Test Desktop, Mobile, Squint Blur e Split-Curtain A/B',
        icon: Eye,
        run: () => onOpenDiscoverCompare?.(),
      },
      {
        id: 'act-save',
        group: 'Azioni Studio',
        label: 'Salva Snapshot / Variante A-B',
        sub: 'Salva la scena corrente nella libreria progetti',
        icon: Save,
        run: () => onSaveProject?.(),
      },
      {
        id: 'act-export-png',
        group: 'Export & File',
        label: 'Esporta PNG Alta Risoluzione',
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
        label: 'Nuovo Canvas Vuoto (0 layer)',
        sub: 'Pulisce la scena corrente',
        icon: FilePlus2,
        run: () => onNewBlank?.(),
      },
      {
        id: 'act-safezones',
        group: 'Vista',
        label: 'Mostra / Nascondi Safe Zones Roblox',
        sub: 'Griglia terzi e angoli UI Discover',
        icon: Grid,
        run: () => onToggleSafeZones?.(),
      },
      {
        id: 'act-code',
        group: 'Vista',
        label: 'Apri / Chiudi Editor JSON Live',
        sub: 'Modifica direttamente il sorgente Scene v2',
        icon: Command,
        run: () => onToggleCode?.(),
      },

      // Quick Compose Scenes
      {
        id: 'cmp-pet',
        group: 'Quick Compose 1-Click',
        label: 'Componi: Pet Simulator 3D Hatch',
        sub: 'Sky Island + Uovo 3D PBR + Drago 3D + Titolo Oro',
        icon: Sparkles,
        run: () =>
          onQuickCompose?.({
            name: 'Mythic Pet Hatch',
            format: 'thumb-16-9',
            layout: 'hero-right',
            world: 'floating-island',
            title: 'MYTHIC PETS',
            badge: '10X LUCK',
            heroUser: 'Builderman',
            prop3d: { propType: 'pet-dragon', slot: 'prop-corner', primaryColor: '#38bdf8', accentColor: '#facc15' },
            textStyle: 'gold-mythic',
          }),
      },
      {
        id: 'cmp-boss',
        group: 'Quick Compose 1-Click',
        label: 'Componi: Inferno Boss Raid 16:9',
        sub: 'Volcano Crater + Shedletsky + Spada 3D + Lava Fire',
        icon: Sparkles,
        run: () =>
          onQuickCompose?.({
            name: 'Inferno Boss Raid',
            format: 'thumb-16-9',
            layout: 'hero-right',
            world: 'volcano-boss',
            title: 'INFERNO BOSS',
            badge: 'UPDATE 15',
            heroUser: 'Shedletsky',
            prop3d: { propType: 'mythic-sword', slot: 'prop-corner', primaryColor: '#ff4d00', accentColor: '#facc15' },
            textStyle: 'lava-boss',
          }),
      },
      {
        id: 'cmp-vs',
        group: 'Quick Compose 1-Click',
        label: 'Componi: Anime Katana VS Split',
        sub: 'Moonlit Dojo + TanqR vs KreekCraft + VS Lightning',
        icon: Sparkles,
        run: () =>
          onQuickCompose?.({
            name: 'Anime Katana Clash',
            format: 'thumb-16-9',
            layout: 'versus-split',
            world: 'anime-dojo',
            title: 'SHADOW CLASH',
            badge: 'NEW FRUIT',
            heroUser: 'TanqR',
            rivalUser: 'KreekCraft',
            textStyle: 'royal-anime',
          }),
      },
      {
        id: 'cmp-vault',
        group: 'Quick Compose 1-Click',
        label: 'Componi: Billionaire Gold Vault',
        sub: 'Gold Vault 3D + Forziere 3D + Dominus + Emerald Cash',
        icon: Sparkles,
        run: () =>
          onQuickCompose?.({
            name: 'Billionaire Vault',
            format: 'thumb-16-9',
            layout: 'hero-right',
            world: 'treasure-vault',
            title: 'MEGA VAULT',
            badge: '$999M FREE',
            heroUser: 'Builderman',
            prop3d: { propType: 'treasure-chest', slot: 'prop-corner', primaryColor: '#7c3f1d', accentColor: '#fbbf24' },
            textStyle: 'emerald-cash',
          }),
      },
    ];

    // 3D Props
    for (const p of PROP_3D_PRESETS.filter((x) => x.id !== 'custom-model')) {
      list.push({
        id: `prop-${p.id}`,
        group: 'Aggiungi Prop 3D PBR',
        label: `+ 3D ${p.label}`,
        sub: p.genre,
        icon: Cuboid,
        run: () => onAddLayer?.('prop3d', { name: `3D ${p.label}`, propType: p.id }),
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

    // 3D Worlds
    for (const w of THREE_SCENE_PRESETS) {
      list.push({
        id: `world-${w.id}`,
        group: 'Aggiungi Mondo 3D',
        label: `+ Mondo 3D: ${w.label}`,
        sub: w.genre,
        icon: Box,
        run: () => onAddLayer?.('three3d', { name: `3D World (${w.id})`, scenePreset: w.id, locked: true }),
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
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 18);
    return items
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.sub.toLowerCase().includes(q) ||
          it.group.toLowerCase().includes(q)
      )
      .slice(0, 22);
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
            placeholder="Cerca comandi, Prop 3D, item Roblox, formati, Color Grade..."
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
