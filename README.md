<div align="center">

# BloxThumb Studio `v7.1`

### Studio **Agent-First** per copertine e icone Roblox

*Personaggi Roblox 3D posabili (`rig3d`), Tipografia 3D Estrusa Pro, Real-Pixel `visualBounds`, Visione Guidata per Agenti AI, Import `.GLB/.OBJ` & Asset Ufficiali Roblox — controllabile in tempo reale da **Antigravity**, **Claude Code**, **Codex**, **Cursor**, CLI o Browser.*

[![Version](https://img.shields.io/badge/version-7.1.0-00d8ff?style=for-the-badge)](./package.json)
[![MCP Tools](https://img.shields.io/badge/MCP_Tools-26-7c3aed?style=for-the-badge)](./server/mcp.js)
[![3D Engine](https://img.shields.io/badge/Three.js-PBR_Rig_%26_GLB-f97316?style=for-the-badge)](./src/engine/three/RobloxRigBuilder.js)
[![Node](https://img.shields.io/badge/Node.js-20%2B-22c55e?style=for-the-badge)](https://nodejs.org/)

<br />

![BloxThumb Studio v7.1 — Interfaccia Live](docs/media/studio-ui.jpg)

</div>

---

## Cosa crea BloxThumb Studio

Queste immagini escono dal motore di BloxThumb Studio, senza ritocchi (qui ridotte a `1600×900`). Gli sfondi sono immagini caricate; personaggi, scritte, etichette ed effetti sono livelli modificabili:

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/showcase-inferno.jpg" alt="Inferno Boss Raid — 3D Rig + Lava Cracks Typography" />
      <p align="center"><sub><b>Inferno Boss Raid</b> · <code>rig3d</code> (pose <code>hero-slash</code>, spada neon, armor) + Lava Cracks 3D Text + Boss HP HUD</sub></p>
    </td>
    <td width="50%">
      <img src="docs/media/showcase-vault.jpg" alt="Mega Vault Heist — 3D Rig Flex Rich + Gold Foil" />
      <p align="center"><sub><b>Mega Vault Heist</b> · <code>rig3d</code> (pose <code>flex-rich</code>, corona 24K, mazzetta) + Gold Foil Text + Money Rain</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/showcase-datacenter.jpg" alt="Data Center Simulator — Official Roblox Avatar + Pro GFX" />
      <p align="center"><sub><b>Data Center Simulator</b> · Avatar Ufficiale Roblox + Cyber/Gold 3D Typography + Badge & Sparkles</sub></p>
    </td>
    <td width="50%">
      <img src="docs/media/guided-vision.jpg" alt="Guided Agent Vision con Real-Pixel visualBounds" />
      <p align="center"><sub><b>Guided Agent Vision</b> · Riquadri attorno a scritte e personaggi misurati sui <b>pixel visibili</b> (<code>visualBounds</code>) + zone coperte dall'interfaccia Roblox</sub></p>
    </td>
  </tr>
</table>

> **Video**: [`docs/media/bloxthumb-showcase.mp4`](docs/media/bloxthumb-showcase.mp4) mostra il flusso con un agente. È stato girato con la versione precedente: interfaccia e personaggi oggi sono diversi.

---

## Come si usa in 3 passi

### Passo 1 — Avvia BloxThumb Studio
Scegli il metodo che preferisci:

| Metodo | Ideale per | Comando / Azione |
| :--- | :--- | :--- |
| **Doppio Click** *(Zero terminale)* | Windows / macOS | Windows: doppio click su `Start-BloxThumb.bat`<br>macOS: doppio click su `Start-BloxThumb.command` |
| **Installer Automatico 1-Comando** | Setup completo + MCP | **Windows (PowerShell):** `.\install.ps1 -GlobalLink -SetupMcp`<br>**macOS / Linux:** `./install.sh --global --setup-mcp` |
| **Standard `npm`** | Sviluppatori | `npm install && npm start` *(build automatica + apre il browser su `http://127.0.0.1:3847`)* |
| **Docker** | Zero Node.js locale | `docker compose up -d` → apri `http://127.0.0.1:3847` |

### Passo 2 — Collega il tuo Agente AI (1 Click o 1 Comando)
Dentro l'app web (pannello destro **Agenti AI**) clicca **Collega** su **Antigravity**, **Claude Code**, **Codex** o **Cursor** — oppure da terminale:

```bash
npm run setup -- --all
```

*(Per verificarne lo stato in qualsiasi momento: `node bin/bloxthumb.js setup --status`.)*

### Passo 3 — Descrivi la tua copertina (e guarda il canvas live!)
Apri il tuo agente AI preferito (con BloxThumb Studio aperto nel browser) e scrivi semplicemente un prompt naturale:

> *"Crea una copertina 16:9 per il mio gioco Roblox **Inferno Boss Raid**: carica `./arena.png` come sfondo, aggiungi un personaggio 3D posato in `hero-slash` con armatura, spada neon e capelli anime, titolo 3D `INFERNO [BOSS] RAID` in stile lava, badge `🔥 FINAL BOSS`, Boss HP bar, verifica i `visualBounds` con le guide, poi esporta in 1920×1080 e in Game Icon 512×512."*

L'agente:
1. Carica i tuoi asset reali sul canvas live.
2. Posa il personaggio 3D e costruisce tipografia, badge, HUD e VFX.
3. Scatta una **Guided Vision (`withGuides: true`)** leggendo i **pixel visibili (`visualBounds`)** e sistema allineamenti, margini e zone coperte dall'interfaccia Roblox.
4. Esporta i PNG ad alta risoluzione direttamente nella cartella `exports/`.

*(Preferisci lavorare a mano? Puoi comunque trascinare, ruotare in 3D, cambiare posa ai giunti, incollare screenshot con `Ctrl+V`, scontornare con **Magic Cutout 1-Click**, premere `Ctrl+K` per la Command Palette o usare la **Chat AI rapida** integrata con Account CLI o API Key dirette!)*

---

## Perché BloxThumb Studio `v7.1` è diverso

| Funzionalità | Cosa fa in pratica |
| :--- | :--- |
| **Personaggio Roblox 3D Posabile (`rig3d`)** | Rig articolato R15 smussato in Three.js con **12 pose dinamiche** (`hero-idle`, `hero-slash`, `victory-jump`, `flex-rich`, `shocked-omg`, `point-left/right`, `running`, ecc.), controllo per-giunto in gradi (testa, torso, spalle, gomiti, gambe, ginocchia), **7 espressioni**, **6 outfit 3D**, **7 cappelli**, occhiali, **8 prop in mano** (spada, mazzetta soldi, trofeo, ban hammer, server GPU, tablet, chiave inglese) e **sync automatico colori da qualsiasi username Roblox**. |
| **Real Pixel `visualBounds` + Guided Vision** | I box di testo/cutout hanno sempre padding trasparente che inganna gli agenti AI. BloxThumb misura scritte, personaggi e immagini sul **canale alpha della tela aperta** (ombre sfumate escluse; etichette e forme usano il loro riquadro) e permette di allineare elementi con `relation: "below" \| "right-of" \| "align-left"` e `gap` in pixel tra i bordi visibili. |
| **Controllo composizione** | Cerca difetti concreti: soggetto tagliato, volto o oggetto in mano coperti, particelle sopra testo o personaggio, scritte sovrapposte, poco contrasto, troppe parole. **100 significa «nessun difetto noto»**: non prevede i clic e non sostituisce uno sguardo. |
| **Pro 3D Extruded Roblox Typography** | Motore Canvas 2D dedicato alle scritte Roblox: **9 font bold**, **6 curve warp** (`arch`, `dip`, `wave`, `bulge`, `slant-up`), **7 pattern** (`gold-foil`, `lava-cracks`, `metallic-chrome`, `ice-crystal`, `halftone-comic`, `neon-stripe`), doppio contorno pop, estrusione 3D sfumata, riflesso glossy, sparkles e highlight `[PAROLA]`. |
| **Asset Reali, `.GLB/.OBJ` & API Roblox** | Carica screenshot locali / render AI (`Ctrl+V` o MCP), **Magic Cutout 1-click** per scontornare sfondi, modelli 3D **`.GLB` / `.GLTF` / `.OBJ`** da Roblox Studio o Blender con illuminazione studio HDR 4-punti, Avatar 3D ufficiali Roblox (`720×720`), Game Icon e item Catalog/UGC (`dominus`, `valkyrie`, `darkheart`, `illumina`, `ban-hammer`, ecc.). |
| **22 VFX 2D + 14 HUD Roblox + 12 LUT Grade** | Effetti pronti (`money-rain`, `god-rays`, `energy-slash`, `anime-aura`, `embers`, `lightning`, `fire-flames`, `star-sparkles`, ecc.), HUD nativi (`boss-hp-bar`, `rarity-pill`, `robux-tag`, `tier-badge`, `vs-divider`, frecce clickbait) e 12 profili Color Grading cinematografici. |
| **Discover Lab, A/B Arena & Smart Reflow** | Anteprima nel feed Roblox Discover (Desktop Dark/Light + Mobile `145px` + **Squint Test Blur 6px**), confronto A/B split-curtain, generatore `4x Varianti`, e conversione **Smart Reflow** `1920×1080 ↔ 512×512 Icon ↔ 1080×1920 Vertical`. |

---

## Controllo Completo per Agenti AI (MCP + CLI)

### Server MCP Ufficiale (`26 Tool · 3 Resource · 2 Prompt`)
Configurato automaticamente con `npm run setup -- --all` (e pronto out-of-the-box per Claude Code via `.mcp.json`):

- **Orientamento & Audit Reale (5)**: `bloxthumb_get_guide`, `bloxthumb_list_catalog`, `bloxthumb_get_scene`, `bloxthumb_audit_scene`, `bloxthumb_autofix_scene`
- **Personaggio 3D Posabile (2)**: `bloxthumb_add_character`, `bloxthumb_pose_character`
- **Asset & Sorgenti Visive (6)**: `bloxthumb_add_image_file`, `bloxthumb_add_model_file`, `bloxthumb_generate_image`, `bloxthumb_fetch_roblox_avatar`, `bloxthumb_fetch_roblox_asset`, `bloxthumb_fetch_roblox_game`
- **Composizione & Modifiche Chirurgiche (10)**: `bloxthumb_compose_scene`, `bloxthumb_batch_edit`, `bloxthumb_add_layer`, `bloxthumb_update_layer`, `bloxthumb_align_layer`, `bloxthumb_remove_layer`, `bloxthumb_reorder_layer`, `bloxthumb_clear_scene`, `bloxthumb_set_scene`, `bloxthumb_set_format`
- **Varianti, Guided Vision & Export (3)**: `bloxthumb_snapshot`, `bloxthumb_render_preview`, `bloxthumb_export_thumbnail`

### Impostazioni del server locale

| Variabile | Serve a |
| :--- | :--- |
| `PORT` / `HOST` | Porta e indirizzo (predefiniti `3847` e `127.0.0.1`) |
| `BLOXTHUMB_DATA_DIR` | Cartella di progetti, immagini caricate ed esportazioni |
| `BLOXTHUMB_ALLOWED_ORIGINS` | Altri siti autorizzati a usare il server, separati da virgola |
| `BLOXTHUMB_TOKEN` | Codice di accesso, almeno 16 caratteri. Senza, se `HOST` apre il server alla rete ne viene creato uno nuovo a ogni avvio |

Il server risponde solo alle pagine di BloxThumb (la sua stessa porta e la versione web ufficiale): un altro sito, o un'altra app locale aperta nel browser, non può leggere i tuoi file né comandare gli agenti.

**Se apri il server alla rete** (`HOST=0.0.0.0` o `docker run -p 3847:3847`) serve un codice di accesso: apri il link `/api/login?token=…` stampato all'avvio (se il codice l'hai scelto tu, inseriscilo nel link al posto di `YOUR_BLOXTHUMB_TOKEN`). Per usare CLI e MCP imposta lo stesso `BLOXTHUMB_TOKEN` sul server e sul client. Per aprire lo studio da un altro dispositivo aggiungi anche il suo indirizzo, per esempio `BLOXTHUMB_ALLOWED_ORIGINS=http://192.168.1.10:3847`. Il collegamento non è cifrato: usalo solo su reti fidate.

### Comandi Rapidi da Terminale (`bloxthumb` & `cli.js`)

```bash
# Launcher unificato
npm start                         # Auto-build + avvia Studio & Bridge + apre il browser
node bin/bloxthumb.js --blank     # Avvia su canvas vuoto 1920x1080
node bin/bloxthumb.js setup --all # Auto-configura MCP per Antigravity, Claude, Codex, Cursor

# Controllo diretto da shell (senza MCP)
node cli.js guide
node cli.js image ./sfondo.png --backdrop
node cli.js character --pose hero-slash --outfit armor --hat crown --prop sword --user TanqR
node cli.js pose <layerId> --pose victory-jump --mirror
node cli.js model ./spada.glb --slot prop-corner
node cli.js layer align subtitle-id --rel title-id --relation below --gap 14
node cli.js audit
node cli.js render --guides --out .bloxthumb/guided.png
node cli.js format icon-1-1
node cli.js export --name copertina-finale --format png
```

---

## Architettura del Progetto

```text
roblox-thumb-studio/
├── src/                      # React + Vite Interactive Canvas, 3D Rig (Three.js), Pro GFX Engine
│   ├── engine/three/         # RobloxRigBuilder.js (rig3d R15) & WebGLStudioRenderer.js (.GLB/.OBJ)
│   ├── engine/               # ProTextEngine, ProVfxEngine, ColorGradingEngine, VisualBoundsEngine
│   └── components/           # Canvas Figma-style, Pose Panel, Typography Designer, Discover Lab, Agent Panel
├── server/                   # Express Local Bridge (SSE live sync), Official MCP Server (26 tools), Roblox Proxy
├── shared/                   # Schema condiviso, controllo composizione, Smart Reflow Composer
├── bin/bloxthumb.js          # Unified Zero-Friction Launcher & 1-Click MCP Auto-Setup
├── cli.js                    # Direct Shell Agent CLI
├── tests/                    # npm test: scena, controllo, icone, server, MCP, CLI e pixel veri in Chrome (CHROME_PATH se non è nel posto solito)
├── .agents/ & .claude/       # Agent Skills pronte per Antigravity, Claude Code & Codex
└── AGENTS.md / CLAUDE.md     # Playbook operativi per agenti esterni
```

---

## Requisiti & Modalità Offline/Statica

- **Consigliato (Full Agent-First)**: Node.js `20+` (`npm install && npm start`).
- **Solo Browser (Static Web / GitHub Pages)**: puoi usare l'editor completo e la Chat AI inserendo una tua API Key (**Gemini**, **Claude**, **OpenAI** o **OpenRouter/Ollama**) in **Impostazioni → API Keys**.
- **Generazione Immagini AI opzionale**: imposta `GEMINI_API_KEY` o `OPENAI_API_KEY` nell'ambiente per abilitare `bloxthumb_generate_image`, oppure carica qualsiasi immagine generata dal tuo agente via `bloxthumb_add_image_file`.
