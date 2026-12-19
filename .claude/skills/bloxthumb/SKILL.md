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
  1. `three3d` (z:0, full-bleed 3D studio world, `locked: true`)
  2. Background VFX (`glow-orb`, `speedlines`, `sunburst`)
  3. Focal Subject (`image`: Roblox 3D avatar, official game icon, or uploaded PNG)
  4. Readability `frame` (`side-fade-left` or `bottom-fade`) — **ALWAYS BELOW TEXT!**
  5. Callouts (`shape`) & Foreground particles (`embers`, `lightning`, `lens-flare`)
  6. `badge` + Main 3D `text` headline (topmost)
- **Roblox Discover Safe Zones**: Keep text/badges inside 4% X / 5% Y margins and **never** put text in the bottom-left (`0..20% W, 84..100% H`) or bottom-right (`78..100% W, 84..100% H`) corners.

## 2. Standard 5-Step Execution Loop
1. **Orient**: Call `bloxthumb_get_guide` (or `node cli.js guide`) to check live browser renderer connection, canvas size, and valid enums.
2. **Compose Fast in 1 Call**: Call `bloxthumb_compose_scene` with `layout` (`hero-right`|`hero-left`|`versus-split`|`center-icon`|`top-headline`|`vertical-poster`), `world` (12 3D worlds), `title`, `badge`, `heroUser`, `colorGrade`.
3. **Audit + Visual Inspection WITH Guides**: Call `bloxthumb_audit_scene` + `bloxthumb_render_preview({ withGuides: true })` to see pixel rulers, safe zones, and `[z:N] layer-id (x,y WxH)` labels drawn onto the real WebGL render.
4. **Refine Atomically**: Use `bloxthumb_batch_edit`, `bloxthumb_align_layer` (with semantic `slot`), `bloxthumb_update_layer`, or `bloxthumb_autofix_scene`.
5. **Verify Clean & Export**: Call `bloxthumb_render_preview({ withGuides: false })`, optionally save A/B variants via `bloxthumb_snapshot`, then export via `bloxthumb_export_thumbnail`.
