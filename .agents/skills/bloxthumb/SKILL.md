---
name: bloxthumb
description: Design, inspect, audit, and export high-CTR 3D Roblox thumbnails and game icons using BloxThumb Studio via MCP tools or CLI.
---

# BloxThumb Studio — AI Agent Playbook

Use this skill whenever the user asks to create, edit, critique, or export a Roblox thumbnail, game icon, banner, or A/B variant in BloxThumb Studio.

## 1. Mental Model (Orient in 5 Seconds)
- **Coordinate System**: Origin `(0, 0)` is **top-left**, units are native canvas pixels (`1920x1080` for 16:9, `512x512` for 1:1 Game Icon, `1080x1920` for 9:16 Vertical).
- **Z-Order Stack**: `layers[0]` is **bottom** (3D world). `layers[last]` is **top** (headline text & badges).
- **Mandatory Stack Order**:
  1. `three3d` (z:0, full-bleed PBR Three.js studio world with `RoomEnvironment` reflections, `locked: true`)
  2. Background VFX (`glow-orb`, `speedlines`, `sunburst`)
  3. Focal Subject (`image`: Roblox 3D avatar, Catalog UGC item `robloxAssetId`, game icon, or uploaded PNG) and/or `prop3d` (transparent PBR 3D Roblox Hero Prop or custom `.GLB/.OBJ`)
  4. Readability `frame` (`side-fade-left` or `bottom-fade`) — **ALWAYS BELOW TEXT!**
  5. Callouts (`shape` including `boss-hp-bar`, `rarity-pill`, `robux-tag`) & Foreground particles (`embers`, `lightning`, `lens-flare`)
  6. `badge` + Main 3D `text` headline (`glossy: true`, topmost)
- **Roblox Discover Safe Zones**: Keep text/badges inside 4% X / 5% Y margins and **never** put text in the bottom-left (`0..20% W, 84..100% H`) or bottom-right (`78..100% W, 84..100% H`) corners where Roblox renders icons/ratings.

## 2. Standard 5-Step Execution Loop (Do NOT Skip Visual Verification!)

### Step 1 — Orient
- Call `bloxthumb_get_guide` (or `node cli.js guide`) once at the start of a task to see live renderer connection status, active canvas dimensions, and valid enums.
- If `rendererConnected` is `false`, tell the user to open `http://127.0.0.1:3847` (or start `npm start`) so live WebGL preview & export work. You can still edit the scene on disk even while offline.

### Step 2 — Compose Fast in 1 Call (Prefer This Over Guessing Coordinates!)
Call `bloxthumb_compose_scene` (or `node cli.js compose --title "..." --world ... --hero ...`):
- Pick `layout`: `hero-right` (classic 16:9), `hero-left`, `versus-split` (2 avatars + VS bolt), `center-icon` (1:1 game icon), `top-headline`, or `vertical-poster` (9:16).
- Pick `world` (12 3D worlds): `cyber-arena`, `floating-island`, `volcano-boss`, `neon-obby`, `treasure-vault`, `haunted-mansion`, `space-station`, `anime-dojo`, `city-heist`, `tropical-beach`, `ice-fortress`, `stadium-arena`.
- Provide short punchy `title` (2–4 words max!), optional `subtitle`, `badge` (e.g. `UPDATE 15`), `heroUser` (real Roblox username/UserId), optional `prop3d` (`mythic-sword`, `pet-egg`, `pet-dragon`, `pet-cat`, `treasure-chest`, `dominus-crown`, `gem-cluster`, `mystery-crate`, `trophy-cup`), optional `robloxAssetId` (e.g. `21070012` Dominus), and optional `callout`.

### Step 3 — Audit (ASCII Grid) + Visual Inspection WITH Spatial Guides
1. Call `bloxthumb_audit_scene` -> inspect CTR score (`0–100`), **16×9 ASCII `visualGrid`** occupancy map, bounding-box quadrant map, and any overlap/clipping/z-order warnings.
2. Call `bloxthumb_render_preview({ withGuides: true })` (or `node cli.js render --guides`) -> the screenshot has **pixel rulers, safe-zone corners, and exact `[z:N] layer-id (x,y WxH)` boxes** overlaid on the real Three.js + 3D Prop + Avatar + Typography render!

### Step 4 — Surgical Refinement (Batch Edits, 3D Props, UGC Items & Semantic Slots)
- Never rewrite the entire scene JSON for small tweaks! Use `bloxthumb_batch_edit` (multiple `add`/`update`/`align`/`remove`/`reorder`/`colorGrade` ops in 1 atomic call), `bloxthumb_add_3d_prop`, `bloxthumb_fetch_roblox_asset`, or `bloxthumb_update_layer`.
- When adding or moving layers, use semantic `slot` names instead of guessing coordinates:
  `full-bleed`, `title-left`, `title-right`, `title-top`, `title-bottom`, `title-center`, `subtitle-left`, `subtitle-right`, `hero-right`, `hero-left`, `hero-center`, `rival-left`, `rival-right`, `badge-top-left`, `badge-top-right`, `badge-top-center`, `callout-center`, `callout-arrow`, `prop-left`, `prop-right`, `prop-center`, `prop-corner`.
- For mechanical issues (clipped text, world not at z:0, frame above text), call `bloxthumb_autofix_scene`.

### Step 5 — Final Clean Preview, A/B Snapshots & Export
- Call `bloxthumb_render_preview({ withGuides: false })` to verify the clean final artwork.
- If testing multiple concepts, save each with `bloxthumb_snapshot({ action: "save", name: "Variant A" })` so the user can flip between them in the Projects panel.
- Export full resolution via `bloxthumb_export_thumbnail({ format: "png", filename: "..." })`.
