<div align="center">

# BloxThumb Studio

**Thumbnails and icons for Roblox games: describe the game, your AI agent builds the cover, you adjust any part of it.**

[Try the editor in the browser](https://andreagiro102-blip.github.io/roblox-thumb-studio/) · [For agents](./AGENTS.md) · [Italiano](./README.md)

![Nine covers made with BloxThumb](docs/media/covers.jpg)

**[Watch the video (40 seconds, in Italian)](docs/media/presentazione.mp4)**

</div>

Each cover above comes from **a title and one sentence**:

```bash
node cli.js cover "Volcano Escape" --concept "obby where you run from lava" --export volcano
```

No terminal and no agent needed either: type a title and a sentence on the editor's empty canvas and press **Crea**.

Worlds, characters, creatures and lettering are drawn by the project's own 3D engine: no AI images, no downloaded models. They stay separate layers, so you can change a pose, the title or the scenery without starting over. The editor's interface is in Italian.

## Does it work with a small model?

The same requests, given to **Claude Haiku 5.5** with version 8.0 (left) and 9.0 (right), with no help and no retouching. One image per request, so take it as an example, not as a statistic.

![Same model, same requests: 8.0 on the left, 9.0 on the right](docs/media/small-model.jpg)

The model already used the tool well: the drawing engine was the limit. In version 9 the world lights the character and receives its shadow, every picture is the average of dozens of passes (soft shadows, blurred background, clean edges), the character has a real face, hair and clothes, and the sticker outline is gone.

## Install

You need [Node.js 20 or later](https://nodejs.org/).

```bash
npm install
npm start                  # opens the studio at http://127.0.0.1:3847
npm run setup -- --all     # connects Antigravity, Claude Code, Codex and Cursor
```

Then ask your agent, in your own words: *"Make a cover for my game Pet Paradise, a simulator where you collect rare pets. Then the icon."*
With the studio open you watch the cover change live. With it closed, the agent starts it and draws in a hidden Chrome (Chrome, Edge or Chromium required).

## What is inside

- **15 generated 3D worlds** (volcano, meadow, candy, haunted hall, neon city, jungle, island, space, vault, dojo, arena, factory, shops, snow, sky obby) by day, sunset or night
- **10 creatures**, and a **poseable Roblox character**: 15 poses, free joints, expressions, 5 hairstyles, outfits, hats, props, colors from a Roblox user
- **3D lettering**, badges, HUD bars, 22 effects, 12 color grades
- **Your own pictures**: game screenshots, PNG, `.glb`/`.obj` models, official Roblox avatars and items
- 1920×1080, 512×512 and 1080×1920
- A check for known defects (back turned, face covered, title too small, overlaps). A score of 100 means "no known defect", not "good": the last look is yours

27 MCP tools and a CLI with the same functions: see [AGENTS.md](./AGENTS.md). Server settings are in the [Italian README](./README.md#per-chi-sviluppa-agenti).

---

[MIT](./LICENSE) license. Independent project, not affiliated with Roblox Corporation.
