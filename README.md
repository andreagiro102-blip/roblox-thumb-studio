# BloxThumb Studio

**AI-First Roblox Thumbnail & Game Icon Studio** built with real **Three.js WebGL 3D** environments, official **Roblox 3D Avatar & Game Icon** rendering, Figma-style direct canvas polish, **Account CLI + Direct API Keys**, and **Direct External AI Agent Control (MCP Server + CLI + REST API)**.

Starts by default on a **clean blank canvas** ready for AI prompts, external MCP/CLI agents, PNG drops, or 1-click starter templates.

---

## Installazione Rapida (Scegli la tua opzione)

| Opzione | Ideale per | Come si usa |
| :--- | :--- | :--- |
| **1. Doppio Click** | Zero terminale (Windows / macOS) | Windows: doppio click su `Start-BloxThumb.bat`<br>macOS: doppio click su `Start-BloxThumb.command` |
| **2. Installer 1-Comando** | Setup completo automatico + MCP | **Windows (PowerShell):** `.\install.ps1 -GlobalLink -SetupMcp`<br>**macOS / Linux:** `./install.sh --global --setup-mcp` |
| **3. Launcher `npm` / CLI Globale** | Sviluppatori & terminale | `npm install && npm start` (auto-build + apre il browser)<br>Oppure `npm link` → poi `bloxthumb` ovunque |
| **4. Docker Compose** | Zero installazione Node.js | `docker compose up -d` → apri `http://127.0.0.1:3847` |
| **5. Solo Browser (API Key)** | Static Web / GitHub Pages | Apri il sito statico e inserisci la tua API Key (Gemini, Claude, OpenAI, OpenRouter) in **Impostazioni → API Keys** |

### Comandi del Launcher Unificato (`bloxthumb`)
```bash
bloxthumb                    # Auto-build se serve, avvia Studio + Bridge e apre il browser
bloxthumb --blank            # Avvia forzando un canvas vuoto 1920x1080
bloxthumb --port 4000        # Porta personalizzata
bloxthumb setup --status     # Verifica quali agenti AI hanno MCP configurato
bloxthumb setup --all        # Auto-configura MCP in 1 comando (Claude, Codex, Antigravity, Cursor)
bloxthumb mcp                # Avvia il server MCP (stdio)
bloxthumb cli status         # Controlla lo Studio da shell
```

---

## Core Features (v5.0)
- **PBR 3D Worlds + Standalone 3D Roblox Hero Props (`prop3d`) + `.GLB`/`.OBJ` Import**:
  - **12 Three.js WebGL PBR 3D Worlds** potenziati con riflessioni studio `RoomEnvironment`, particelle atmosferiche 3D e fasci volumetrici (`cyber-arena`, `floating-island`, `volcano-boss`, `neon-obby`, `treasure-vault`, `haunted-mansion`, `space-station`, `anime-dojo`, `city-heist`, `tropical-beach`, `ice-fortress`, `stadium-arena`).
  - **10 Oggetti 3D PBR Trasparenti (`prop3d`)** trascinabili e orientabili ovunque sul canvas: `mythic-sword`, `pet-egg`, `pet-dragon`, `pet-cat`, `treasure-chest`, `dominus-crown`, `gem-cluster`, `mystery-crate`, `trophy-cup`, più import diretto di modelli **`.GLB` / `.GLTF` / `.OBJ`** esportati da **Roblox Studio (`Export Selection`)** o **Blender**!
  - **Modalità Orbita 3D Interattiva**: trascina direttamente sul canvas per orientare in tempo reale la camera 3D del mondo o la posa del prop 3D.
- **Roblox Creator Asset Superpowers + Magic Background Cutout**:
  - Importa **Avatar 3D Roblox** (username/UserId), **Game Icons** (Universe/Place ID), e **Catalog / UGC Items ufficiali Roblox** (Dominus Empyreus, Valkyrie Helm, Darkheart, Illumina, Domino Crown, Ban Hammer, Bloxy Cola o qualsiasi Asset ID).
  - **Magic Cutout 1-Click (Rimuovi Sfondo)**: scontorna istantaneamente screenshot incollati da Roblox Studio (`Ctrl+V`) con flood-fill dai bordi e feather morbido.
  - **Elementi HUD Roblox nativi & Tipografia Glossy**: `boss-hp-bar`, `rarity-pill` (`MYTHIC · 0.001%`), `robux-tag`, doppio bordo esterno, prospettiva 3D e riflesso glossy studio.
- **Pro Creative Studio Ergonomics**:
  - **Multi-Selezione & Gruppo**: `Shift+Click` o selezione rettangolare (marquee) su canvas vuoto, spostamento in gruppo e barra allineamento (Sinistra/Centro/Destra/Alto/Medio/Basso).
  - **Command Palette (`Ctrl+K`)**: accesso istantaneo da tastiera a tutti i comandi, 3D Props, item Roblox, formati, Color Grade e Quick Compose.
  - **Roblox Discover Lab & Confronto A/B Split-Curtain**: simula il feed Roblox Discover (Desktop Dark/Light + Mobile 145px + **Squint Test Blur 6px**) e confronta due varianti con cursore split-screen A/B.
  - **Kit Export Roblox (1-Click) & Bundle `.bloxthumb.json`**: esporta in un solo click `1920×1080` + `512×512 Icon` + `1280×720 HD`, oppure salva/importa progetti `.bloxthumb.json`.
- **AI-First Autopilot CTR + Direct External Agents (23 MCP Tools + ASCII Spatial Grid + Guided Vision)**:
  - **Autopilot CTR (2-Pass)** nella Chat AI integrata: valuta automaticamente lo score CTR della scena generata, applica fix meccanici e, se serve, scatta uno screenshot con guide spaziali per un secondo passaggio automatico di rifinitura visiva.
  - Server **MCP v5.0** (`server/mcp.js` + `.mcp.json`) con **23 tool**, **3 Resource**, **3 Prompt**, **griglia spaziale ASCII 16×9 (`visualGrid`)** nell'audit, **Guided Agent Vision (`withGuides: true`)**, e skill incluse in `.agents/skills/bloxthumb/` e `.claude/skills/bloxthumb/`.
  - Connessione automatica a **Antigravity (`agy`)**, **Claude Code (`claude`)** e **Codex (`codex`)** con usage account + supporto **API Key** dirette (Gemini, Claude, OpenAI, Custom/OpenRouter).

---

## Collega un Agente AI Esterno (1-Click o Manuale)

### 1-Click Automatico (Consigliato)
```bash
npm run setup -- --all
# oppure selettivo:
node bin/bloxthumb.js setup --codex --claude --antigravity --cursor
```
Puoi anche cliccare **Auto-Configura MCP** direttamente nel pannello **Agenti (MCP / CLI)** dentro la web app.

### Shell Agent CLI (Senza MCP)
```bash
node cli.js guide
node cli.js compose --title "INFERNO BOSS" --world volcano-boss --hero TanqR --badge "UPDATE 15"
node cli.js audit
node cli.js render --guides --out .bloxthumb/guided.png
node cli.js project save "Variante A"
node cli.js format icon-1-1
node cli.js export --name my-icon
```
