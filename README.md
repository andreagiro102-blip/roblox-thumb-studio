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

## Core Features (v4.0)
- **Blank Canvas by Default + 1-Click Quick Compose**: Parte da un canvas pulito (0 layer) con pulsante **Nuovo**, **Composizione Rapida** per genere, **Ctrl+V** per incollare screenshot PNG direttamente dagli appunti, e 8 template 3D opzionali.
- **Projects & A/B Variants Library**: Salva, confronta e ricarica varianti A/B della tua thumbnail (su disco `thumbnails/projects/` con anteprima miniatura o `localStorage` in modalità static web).
- **Real-Time Spatial CTR Audit & Auto-Fix**: Analizza in tempo reale overlap tra testo e avatar, safe zone di Roblox Discover (angoli UI), z-order, dimensioni leggibili su mobile e offre **Auto-Fix Layout** o **Rifinisci con AI** in 1 click.
- **AI-First Persistent Workflow**: Barra destra sempre attiva (`Chat AI` + `Agenti MCP/CLI`) con azioni rapide CTR e prompt consapevoli dell'audit spaziale corrente.
- **Direct AI Agent Control & Orientation (21 MCP Tools + 3 Resources + 3 Guided Prompts + Bundled Skills)**:
  - Server **MCP** ufficiale (`server/mcp.js` + `.mcp.json`) con istruzioni di orientamento integrate, `bloxthumb_get_guide`, `bloxthumb_compose_scene` (crea scene bilanciate in 1 chiamata), `bloxthumb_audit_scene`, `bloxthumb_batch_edit`, slot semantici e skill incluse in `.agents/skills/bloxthumb/` e `.claude/skills/bloxthumb/`.
  - **Guided Agent Vision (`bloxthumb_render_preview({ withGuides: true })`)**: gli agenti possono scattare screenshot con righelli pixel, safe zones e bounding box `[z:N] layer-id` disegnati sopra il render WebGL reale per orientarsi al pixel!
- **12 Three.js WebGL 3D Worlds + Post-Processing Color Grading**: Include `cyber-arena`, `floating-island`, `volcano-boss`, `neon-obby`, `treasure-vault`, `haunted-mansion`, `space-station`, `anime-dojo`, `city-heist`, `tropical-beach`, `ice-fortress`, `stadium-arena` + 6 look di Color Grading, doppio rim-light e sfumatura base sugli avatar, doppio bordo e prospettiva 3D sui testi.
- **Pro Canvas Ergonomics**: Selezione, drag, resize 8-punti, rotazione, smart snap tra layer, pan (`Spazio + Trascina` o tasto centrale), drag-and-drop riordino layer, menu tasto destro, e preview **Roblox Discover Desktop + Mobile**.
- **Account Subscription CLI + Direct API Keys**:
  - Rileva automaticamente **Antigravity (`agy`)**, **Claude Code (`claude`)** e **Codex (`codex`)** usando l'abbonamento del tuo account.
  - Supporta **Gemini API**, **Anthropic Claude API**, **OpenAI API** e **Custom / OpenRouter / Ollama** (salvate solo in `localStorage`).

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
