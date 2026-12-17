# BloxThumb Studio — AI Agent Instructions

This repository is an AI-native **Roblox Thumbnail & Game Icon Studio**.

## Live Editing Workflow (Hot-Reload)
When the user asks you (Antigravity, Claude Code, or Codex) to create or edit a Roblox thumbnail:
1. Edit **`thumbnails/active.html`** directly.
2. When BloxThumb Studio is running (`npm run dev`), saving `thumbnails/active.html` automatically hot-reloads the live preview canvas in the browser via SSE (`/api/workspace/watch`).
3. Write **only** the stage snippet (`<style>`, HTML/SVG/Canvas markup, and optional `<script>`). Do **not** include `<!DOCTYPE>`, `<html>`, `<head>`, or `<body>`.

## Stage Resolution & Safe Zones
- Default **Game Thumbnail**: `1920x1080` (`#stage` is sized exactly to the active preset).
- **Game Icon**: `512x512`.
- Keep critical text/faces at least `90px` inside edges (avoid bottom-left and bottom-right corners where Roblox places UI overlays).

## Built-in CSS Utilities
- Typography: `.rbx-title` combined with `.rbx-text-gold`, `.rbx-text-emerald`, `.rbx-text-fire`, `.rbx-text-cyber`, `.rbx-text-mythic`, or `.rbx-text-white`
- Fonts loaded automatically: `'Lilita One'`, `'Titan One'`, `'Fredoka'`, `'Bangers'`, `'Luckiest Guy'`, `'Bungee'`, `'Rubik'`, `'Montserrat'`
- Backgrounds & overlays: `.rbx-sunburst`, `.rbx-speedlines`, `.rbx-halftone`, `.rbx-vignette`
- Rim glows: `.rbx-glow-gold`, `.rbx-glow-purple`, `.rbx-glow-cyan`, `.rbx-glow-red`, `.rbx-glow-green`
- Badges: `.rbx-badge` + `.rbx-badge-update` / `.rbx-badge-op` / `.rbx-badge-vs` / `.rbx-robux-tag`

## Built-in `window.RbxThumb` JS SDK
- `RbxThumb.avatar(usernameOrId, { type: 'full' | 'headshot' | 'bust', size: 720 })` -> CORS-safe proxied Roblox avatar URL
- `RbxThumb.gameIcon(placeOrUniverseId, 512)` -> CORS-safe proxied Roblox game icon URL
- `RbxThumb.drawParticles(canvasEl, { type: 'stars'|'sparks'|'coins'|'lightning'|'confetti'|'embers', count, colors })`
- `RbxThumb.drawStuds(canvasEl, { color, dark, highlight, rows, cols })`
- `RbxThumb.drawBlockyCharacter(el, { skin, shirt, shirtAccent, pants, hair, face: 'hyped'|'angry'|'cool'|'shocked', pose: 'hero'|'run'|'victory', accessory: 'crown'|'halo'|'sword'|'wings'|'none', scale })`
- `RbxThumb.drawPet(el, { style: 'dragon'|'cat'|'dog'|'dominus', rarity: 'mythic'|'legendary'|'epic'|'rare', scale })`
