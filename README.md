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

## Core Features
- **Blank Canvas by Default**: Parte da un canvas pulito (0 layer) con azione **Nuovo** nella topbar, guida non esportabile e 8 template 3D opzionali in **Assets**.
- **AI-First Persistent Workflow**: Barra destra sempre attiva (`Chat AI` + `Agenti MCP/CLI`) che non perde mai cronologia, prompt o sessioni mentre ritocchi gli elementi.
- **Direct AI Agent Control (13 MCP Tools + CLI + REST API)**:
  - Server **MCP** ufficiale (`server/mcp.js` + `.mcp.json`) + **Auto-Configurazione 1-click** sia da terminale (`npm run setup -- --all`) che direttamente dalla UI.
  - **Live Vision Feedback (`bloxthumb_render_preview`)**: gli agenti esterni scattano screenshot reali del canvas WebGL+DOM, valutano il risultato visivamente, lo rifiniscono ed esportano PNG/JPG in `exports/`.
- **Zero-Breakage Smart Aspect Reflow**: Passa tra `1920×1080` (16:9), `512×512` (1:1 Game Icon), `1280×720` (HD) e `1080×1920` (9:16 Vertical) senza rompere il layout.
- **9 Real Three.js WebGL 3D Worlds** & **8 Editable Layer Types** (3D World, Roblox 3D Avatar / Game Icon / PNG, 3D Extruded Text, Badges, GFX Callout Shapes, Readability Frames, 12 VFX Effects, Custom HTML/CSS Code).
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
node cli.js status
node cli.js clear --format thumb-16-9
node cli.js template haunted-doors-horror
node cli.js format icon-1-1
node cli.js render --out .bloxthumb/preview.png
node cli.js export --name my-icon
```
