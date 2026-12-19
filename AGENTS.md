# BloxThumb Studio — AI Agent Orientation & Playbook (v5.0)

BloxThumb Studio is an **AI-First** Roblox Thumbnail & Game Icon studio.
As an AI agent, you do **90%+ of the creative staging, composition, 3D world lighting, avatar framing, typography, VFX, and CTR auditing** — leaving the human only quick final polish.

---

## 1. Quick Orientation (Coordinate System & Stack Rules)

- **Origin `(0, 0)`**: Top-left in native canvas pixels (`1920×1080` default 16:9, `512×512` 1:1 Icon, `1280×720` HD, `1080×1920` Vertical).
- **Z-Order**: `layers[0]` = bottom backdrop. `layers[last]` = frontmost foreground.
- **Correct Layer Stack**:
  ```
  z:0  three3d   (Full-bleed PBR Three.js 3D Studio World with RoomEnvironment, locked: true)
  z:1  vfx       (Background glow-orb / speedlines / sunburst)
  z:2  image/prop3d (Roblox 3D Avatar, Catalog UGC Item, Game Icon, PNG, or PBR 3D Hero Prop / .GLB/.OBJ)
  z:3  frame     (side-fade-left or bottom-fade readability backing — ALWAYS BEHIND TEXT!)
  z:4  shape/vfx (Clickbait arrows, Boss HP bar, Rarity pill, Robux tag, foreground embers/lightning)
  z:5+ badge/text(Impact badge + Giant 3D glossy extruded title — TOPMOST)
  ```
- **Roblox Discover Safe Zones**: Keep readable text/badges inside 4% X / 5% Y margins and out of the bottom-left (`0..20% W, 84..100% H`) and bottom-right (`78..100% W, 84..100% H`) corners where Roblox overlays UI badges/ratings.

---

## 2. Recommended 5-Step Agent Workflow

1. **Orient** — Call `bloxthumb_get_guide` (or `node cli.js guide`) to verify `rendererConnected`, canvas size, valid enums, and current CTR score.
2. **Compose Fast in 1 Call** — Call `bloxthumb_compose_scene` (or `node cli.js compose`) with a high-level brief (`layout`, `world`, `title`, `badge`, `heroUser`, `textStyle`, `colorGrade`). This creates a mathematically balanced, zero-overlap scene instantly without guessing pixel coordinates.
3. **Spatial Audit + Guided Vision** — Call `bloxthumb_audit_scene` AND `bloxthumb_render_preview({ withGuides: true })` (or `node cli.js render --guides`). The guided screenshot draws pixel rulers, Roblox safe-zone corners, and `[z:N] layer-id (x,y WxH)` boxes directly over the real Three.js + Avatar + Typography render!
4. **Surgical Refinement** — Use `bloxthumb_batch_edit` (multiple ops in 1 atomic turn), `bloxthumb_add_layer` / `bloxthumb_align_layer` (with semantic `slot` names!), `bloxthumb_update_layer`, or `bloxthumb_autofix_scene`.
5. **Final Clean Check, A/B Snapshots & Export** — Verify clean artwork with `bloxthumb_render_preview({ withGuides: false })`, save variants with `bloxthumb_snapshot({ action: "save", name: "Variant A" })`, and export full-res PNG/JPG with `bloxthumb_export_thumbnail`.

---

## 3. MCP Tools (23 Tools + 3 Resources + 3 Guided Prompts)

MCP server: `node server/mcp.js` (configured automatically via `.mcp.json` or `node bin/bloxthumb.js setup --all`).

- **Orientation & Audit**: `bloxthumb_get_guide`, `bloxthumb_list_catalog`, `bloxthumb_get_scene`, `bloxthumb_audit_scene` (includes 16×9 ASCII `visualGrid`), `bloxthumb_autofix_scene`
- **Fast Creation**: `bloxthumb_compose_scene` (supports `prop3d` & `robloxAssetId`), `bloxthumb_apply_template`, `bloxthumb_clear_scene`, `bloxthumb_set_scene`, `bloxthumb_set_format`
- **Surgical & Batch Edits**: `bloxthumb_batch_edit`, `bloxthumb_add_3d_prop`, `bloxthumb_add_layer` (supports `slot`), `bloxthumb_update_layer`, `bloxthumb_align_layer`, `bloxthumb_remove_layer`, `bloxthumb_reorder_layer`
- **Roblox Assets**: `bloxthumb_fetch_roblox_avatar`, `bloxthumb_fetch_roblox_asset` (Catalog UGC items), `bloxthumb_fetch_roblox_game`
- **A/B Variants & Vision**: `bloxthumb_snapshot` (`list|save|load|delete|undo|redo`), `bloxthumb_render_preview` (`withGuides: true|false`), `bloxthumb_export_thumbnail`
- **MCP Resources**: `bloxthumb://guide`, `bloxthumb://scene`, `bloxthumb://catalog`
- **MCP Prompts**: `design-roblox-thumbnail`, `critique-and-polish`, `create-ab-variants`

---

## 4. Agent CLI Reference (Shell-Only, Zero MCP Config)

```bash
node cli.js guide                                           # Orientation handbook + live status
node cli.js compose --title "INFERNO BOSS" --world volcano-boss --hero TanqR --badge "UPDATE 15"
node cli.js audit                                           # Spatial overlap, clipping & CTR score
node cli.js render --guides --out .bloxthumb/guided.png     # Live WebGL preview WITH layer IDs & rulers
node cli.js batch --json '[{"op":"update","id":"title-main","patch":{"fontSize":210}},{"op":"colorGrade","preset":"anime-pop"}]'
node cli.js autofix                                         # Mechanical z-order & safe-bounds fix
node cli.js project save "Variant A"                        # Save A/B variant snapshot
node cli.js format icon-1-1                                 # Smart reflow to 512x512 Game Icon
node cli.js export --name final-thumb --format png          # Full-res export to exports/
```

---

## 5. Quick Enum Cheat Sheet

- **Layout Archetypes**: `hero-right`, `hero-left`, `versus-split`, `center-icon`, `top-headline`, `vertical-poster`
- **Semantic Slots**: `full-bleed`, `title-left`, `title-right`, `title-top`, `title-bottom`, `title-center`, `subtitle-left`, `subtitle-right`, `hero-right`, `hero-left`, `hero-center`, `rival-left`, `rival-right`, `badge-top-left`, `badge-top-right`, `badge-top-center`, `callout-center`, `callout-arrow`, `prop-left`, `prop-right`, `prop-center`, `prop-corner`
- **12 Three.js PBR 3D Worlds**: `cyber-arena`, `floating-island`, `volcano-boss`, `neon-obby`, `treasure-vault`, `haunted-mansion`, `space-station`, `anime-dojo`, `city-heist`, `tropical-beach`, `ice-fortress`, `stadium-arena`
- **10 PBR 3D Hero Props (`prop3d`)**: `mythic-sword`, `pet-egg`, `pet-dragon`, `pet-cat`, `treasure-chest`, `dominus-crown`, `gem-cluster`, `mystery-crate`, `trophy-cup`, `custom-model` (`.glb`/`.gltf`/`.obj`)
- **Verified Roblox UGC Asset Slugs**: `dominus` (`21070012`), `dominus-gold` (`138932314`), `valkyrie` (`1365767`), `darkheart` (`16895215`), `illumina` (`16641274`), `domino-crown` (`1031429`), `ban-hammer` (`10468797`), `bloxy-cola` (`10472779`)
- **Color Grades**: `none`, `vibrant-roblox`, `anime-pop`, `cinematic-teal`, `golden-hour`, `horror-cold`
- **Text Style Presets**: `gold-mythic`, `cyber-ice`, `lava-boss`, `emerald-cash`, `royal-anime`, `horror-blood`, `clean-white`
