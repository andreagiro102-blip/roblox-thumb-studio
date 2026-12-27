<div align="center">

# BloxThumb Studio

**Type your Roblox game's title and one sentence. Get the thumbnail.**

**[Try it in the browser](https://andreagiro102-blip.github.io/roblox-thumb-studio/)** · [Install](#install) · [For agents](./AGENTS.md) · [Italiano](./README.md)

[![From a title and a sentence to a cover](docs/media/demo.webp)](docs/media/presentazione.mp4)

[Watch the full video, with music (41 seconds, captions in Italian)](docs/media/presentazione.mp4)

</div>

- **Made by you or by your AI agent.** Type a title and a sentence in the editor, or ask Antigravity, Claude Code, Codex or Cursor for the cover.
- **Every part can be changed.** World, character, creatures and title stay separate layers: change a pose or a word without starting over.
- **No AI-generated images.** Everything you see here is drawn by the project's own 3D engine. Free and open source.

The editor's interface is in Italian.

## Nine games, nine sentences

![Nine covers made with BloxThumb](docs/media/covers.jpg)

Each one comes from a title and one sentence, with no retouching. *Dragon Raid*, for example, from "knights fighting a dragon": the program picked the arena, the armor, the sword and the angry dragon.

## Install

You need [Node.js 20 or later](https://nodejs.org/).

```bash
npm install
npm start                  # opens the studio at http://127.0.0.1:3847
npm run setup -- --all     # connects Antigravity, Claude Code, Codex and Cursor
```

Then ask your agent, in your own words: *"Make a cover for my game Pet Paradise, a simulator where you collect rare pets. Then the icon."*
With the studio open you watch the cover change live. With it closed, the agent starts it and draws in a hidden Chrome (Chrome, Edge or Chromium required).

![The BloxThumb editor](docs/media/studio-ui.jpg)

## What is inside

- **15 generated 3D worlds** (volcano, meadow, candy, haunted hall, neon city, jungle, island, space, vault, dojo, arena, factory, shops, snow, sky obby) by day, sunset or night
- **10 creatures**, and a **poseable Roblox character**: 15 poses, free joints, expressions, 5 hairstyles, outfits, hats, props, colors from a Roblox user
- **3D lettering**, badges, HUD bars, 22 effects, 12 color grades
- **Your own pictures**: game screenshots, PNG, `.glb`/`.obj` models, official Roblox avatars and items
- 1920×1080, 512×512 and 1080×1920
- A check for known defects (back turned, face covered, title too small, overlaps). A score of 100 means "no known defect", not "good": the last look is yours

## A small model is enough

The same requests, given to **Claude Haiku 5.5** with version 8 (left) and version 9 (right), with no help and no retouching:

![Same model, same requests: 8.0 on the left, 9.0 on the right](docs/media/small-model.jpg)

The model already used the tool well: the drawing was the limit. In version 9 the world lights the character and receives its shadow, the background is blurred as in a photo, and faces, hair, clothes and titles are new.

One image per request, so take it as an example, not as a statistic. Version 9 has not been tried with Gemini Helium yet.

## For agent developers

27 MCP tools and a CLI with the same functions: see [AGENTS.md](./AGENTS.md). Server settings are in the [Italian README](./README.md#per-chi-sviluppa-agenti).

---

[MIT](./LICENSE) license. Independent project, not affiliated with Roblox Corporation.
