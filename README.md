# BloxThumb Studio

**AI-First Roblox Thumbnail & Game Icon Studio** built with real **Three.js WebGL 3D** environments, official **Roblox 3D Avatar & Game Icon** rendering, Figma-style direct canvas polish, **Account CLI + Direct API Keys**, and **Direct External AI Agent Control (MCP Server + CLI + REST API)**.

## Core Features
- **AI-First Persistent Workflow**: Dedicated right-hand AI Studio (`Chat AI` + `Agenti MCP/CLI`) that stays alive while you tweak elements on the canvas.
- **Direct AI Agent Control (MCP + CLI + REST API)**:
  - Official stdio **MCP Server** (`server/mcp.js` + `.mcp.json`) with 12 tools (`get_scene`, `set_scene`, `add_layer`, `update_layer`, `remove_layer`, `reorder_layer`, `set_format`, `apply_template`, `fetch_roblox_avatar`, `list_catalog`, `render_preview`, `export_thumbnail`).
  - **Live Vision Feedback (`render_preview`)**: External agents (Antigravity, Claude Code, Codex, Cursor) can request a real WebGL+DOM screenshot from the open browser tab, inspect it visually, refine the layout, and export full-res PNG/JPG to `exports/`.
  - **Standalone Agent CLI** (`node cli.js ...`) for terminal-based agents with zero setup.
- **Zero-Breakage Smart Aspect Reflow**: Switch seamlessly between `1920×1080` (16:9), `512×512` (1:1 Game Icon), `1280×720` (HD), and `1080×1920` (9:16 Vertical) — all layers, 3D backdrops, avatars, and 3D typography automatically reflow and rescale cleanly.
- **9 Real Three.js WebGL 3D Worlds**: `cyber-arena`, `floating-island`, `volcano-boss`, `neon-obby`, `treasure-vault`, `haunted-mansion`, `space-station`, `anime-dojo`, `city-heist`.
- **8 Editable Layer Types**: 3D World, Roblox 3D Avatar / Game Icon / PNG, 3D Extruded GFX Text (with 7 one-click style presets), Badges, GFX Callout Shapes (arrows, VS split, starburst, stat card), Readability Frames, 12 VFX Effects, and Custom HTML/CSS Code layers.
- **Account Subscription CLI + Direct API Keys**:
  - Auto-detects **Antigravity (`agy`)**, **Claude Code (`claude`)**, and **Codex (`codex`)** using your existing account subscription.
  - Supports **Gemini API**, **Anthropic Claude API**, **OpenAI API**, and **Custom / OpenRouter / Ollama** keys (stored only in browser `localStorage`).

## Quick Start

```bash
npm install
npm run build
npm start
```
Open `http://127.0.0.1:3847`.

## Connect an External AI Agent

### Claude Code
```bash
claude mcp add bloxthumb-studio -- node server/mcp.js
```

### Codex (`~/.codex/config.toml`)
```toml
[mcp_servers.bloxthumb-studio]
command = "node"
args = ["C:/path/to/roblox-thumb-studio/server/mcp.js"]
```

### Shell Agent CLI (No MCP needed)
```bash
node cli.js status
node cli.js template haunted-doors-horror
node cli.js format icon-1-1
node cli.js render --out .bloxthumb/preview.png
node cli.js export --name my-icon
```
