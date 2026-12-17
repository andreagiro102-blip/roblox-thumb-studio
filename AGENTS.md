# BloxThumb Studio — AI Agent Instructions (MCP + CLI + REST API)

BloxThumb Studio is an **AI-First** Roblox Thumbnail & Game Icon Studio.
You (as an AI agent) are expected to do 90%+ of the design, 3D staging, avatar selection, typography, callouts, and lighting — leaving the human only small final adjustments.

## 1. Preferred Way to Control BloxThumb Studio Directly

### Option A: Official MCP Server (Recommended)
This repo includes `.mcp.json` pointing to `node server/mcp.js` (and supports 1-click auto-setup via `node bin/bloxthumb.js setup --all`).
When connected, you have 13 live tools:
- `bloxthumb_list_catalog` — Discover all 9 Three.js 3D worlds, 12 VFX types, 7 GFX shapes, 5 frames, 9 fonts, text style presets, and 8 templates.
- `bloxthumb_clear_scene` — Reset to a clean blank canvas (0 layers, default startup state), optionally setting format preset or custom dimensions.
- `bloxthumb_get_scene` — Inspect current canvas dimensions, background, and all layers + IDs.
- `bloxthumb_set_scene` — Replace the entire Scene v2 JSON and hot-reload the live browser canvas immediately.
- `bloxthumb_apply_template` — Load a starter 3D template (`cyber-blade-clash`, `sky-island-simulator`, `volcano-boss-raid`, `mega-vault-tycoon`, `square-game-icon`, `haunted-doors-horror`, `moonlit-anime-dojo`, `rainbow-tower-obby`).
- `bloxthumb_set_format` — Switch format (`thumb-16-9`, `icon-1-1`, `banner-hd`, `vertical-9-16`, or custom `width`/`height`) with **smart automatic reflow**.
- `bloxthumb_add_layer` / `bloxthumb_update_layer` / `bloxthumb_remove_layer` / `bloxthumb_reorder_layer` — Surgical layer edits.
- `bloxthumb_fetch_roblox_avatar` — Resolve any Roblox username/UserId into a 720×720 3D avatar render and optionally place it on the canvas.
- `bloxthumb_render_preview` — Capture a live WebGL+DOM screenshot from the open browser tab and return the **actual PNG image** so you can visually inspect your work and iterate!
- `bloxthumb_export_thumbnail` — Save full-resolution PNG/JPG directly into `exports/`.

### Option B: Agent CLI (Shell-only, zero MCP config required)
Make sure the Studio server is running (`npm start` or `npm run dev` on `http://127.0.0.1:3847`):
```bash
node cli.js status
node cli.js clear --format thumb-16-9
node cli.js catalog
node cli.js template moonlit-anime-dojo
node cli.js layer patch dojo-title-1 --json '{"text":"KATANA X"}'
node cli.js avatar Builderman --add
node cli.js format icon-1-1
node cli.js render --out .bloxthumb/preview.png
node cli.js export --name final-thumb --format png
```

### Option C: Direct File Sync
Edit `thumbnails/active.scene.json` directly — the Bridge watches the file and hot-reloads the browser canvas automatically.

## 2. Recommended AI-First Workflow
1. Call `bloxthumb_list_catalog` (or `node cli.js catalog`) to see available 3D worlds, VFX, shapes, frames, and templates.
2. Build or update the scene (`bloxthumb_set_scene` or `bloxthumb_apply_template` + layer patches).
3. Call `bloxthumb_render_preview` (or `node cli.js render`) to **visually inspect** the real Three.js + Avatar + 3D Text render!
4. Fix any overlap, contrast, or framing issues until it looks front-page Roblox quality.
5. Export (`bloxthumb_export_thumbnail`) or leave live on canvas for the human's final polish.
