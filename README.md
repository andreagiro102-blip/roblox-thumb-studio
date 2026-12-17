# BloxThumb Studio

**Editor interattivo a layer + 3D WebGL + AI per Thumbnail e Icone Roblox.**

## Caratteristiche

- **Canvas Interattivo Completo (stile Figma / Photopea)**:
  - Clicca qualsiasi elemento sul canvas per selezionarlo, **trascinalo** con guide magnetiche di allineamento (snap), **ridimensionalo** con le 8 maniglie (con scala proporzionale del testo), **ruotalo** e fai **doppio click** sui testi per modificarli direttamente sul canvas.
  - Scorciatoie da tastiera: `Ctrl+Z` / `Ctrl+Shift+Z` (Undo/Redo), `Ctrl+D` (Duplica), `Delete` (Elimina), Frecce (`1px`, con `Shift` = `10px`), `Ctrl+Rotella` (Zoom).
  - Trascina qualsiasi render PNG da Blender o Roblox Studio direttamente sul canvas.
- **Motore 3D WebGL (Three.js) + Avatar 3D Roblox Reali**:
  - 5 ambientazioni 3D WebGL PBR reali con texture Roblox Stud, luci a 3 punti, ombre morbide e ACES Filmic tone mapping (`Cyber Arena`, `Sky Island`, `Volcano Crater`, `Tower Obby`, `Gold Vault`) con controlli di orbita/altezza/distanza camera ed esposizione.
  - Importazione diretta di **Avatar 3D Roblox reali** (720×720 PNG trasparenti dall'API ufficiale Roblox via proxy CORS-safe) con rim-light, contrasto, saturazione e outline regolabili.
  - Tipografia 3D estrusa multi-livello + VFX procedurali (fulmini, scintille, bokeh, lens flare, speedlines, vignette) + layer **Codice HTML/CSS** personalizzato.
- **AI Studio: Account CLI + API Keys Dirette**:
  - **Modalità Account CLI (No API Key)** tramite bridge locale: si collega automaticamente a **Antigravity (`agy`)**, **Claude Code (`claude`)** e **Codex (`codex`)** usando l'abbonamento del tuo account.
  - **Modalità API Key Diretta**: supporta **Gemini API**, **Claude API**, **OpenAI API** e qualsiasi endpoint **OpenAI-compatible / OpenRouter / Ollama** (chiavi salvate solo nel `localStorage` del browser; funziona anche standalone su GitHub Pages senza bridge).
  - **Vision Preview** opzionale + **Hot-Reload** del file `thumbnails/active.scene.json` per agenti AI esterni.

## Avvio

```bash
npm install
npm run dev       # Web App + Local Bridge (http://localhost:5173)
```

Oppure in modalità produzione singolo processo:

```bash
npm run build
npm start         # http://127.0.0.1:3847
```

Per usare GitHub Pages con gli account CLI locali e il proxy Avatar Roblox:

```bash
npm run bridge    # Espone il bridge locale su http://127.0.0.1:3847
```
