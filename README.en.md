<div align="center">

# BloxThumb Studio

**Type your Roblox game's title and one sentence. Get the thumbnail: world, character, enemies and title, already posed.**

**[Try it in the browser](https://andreagiro102-blip.github.io/roblox-thumb-studio/)** · [Install](#install) · [For agents](./AGENTS.md) · [Italiano](./README.md)

[![From a title and a sentence to a cover](docs/media/demo.webp)](docs/media/presentazione.mp4)

[Watch the full video, with music (41 seconds, captions in Italian)](docs/media/presentazione.mp4)

</div>

- **Made by you or by your AI agent.** Type a title and a sentence in the editor, or ask Antigravity, Claude Code, Codex or Cursor for the cover.
- **Every part can be changed.** World, character, creatures and title stay separate layers: change a pose or a word without starting over.
- **No AI-generated images.** Everything you see here is drawn by the project's own 3D engine. Free and open source.

The editor's interface is in Italian.

## Twelve games, twelve sentences

![Twelve covers made with BloxThumb](docs/media/covers.jpg)

Each one comes from a title and one sentence, with no retouching. From "escape from the prison without being caught by police", for example, the program picked the prison, the orange jumpsuit and the escape.

It knows the most played kinds of game, in English and Italian: obby, racing, football, zombies, farming, fishing, prison, superheroes, fashion, magic school, anime, tycoon, pets, horror, dinosaurs. Each has its own place, costume and enemies, and the character changes from one game to the next.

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

- **22 generated 3D worlds** by day, sunset or night: volcano, meadow, candy, haunted hall, neon city, jungle, island, space, vault, dojo, arena, factory, shops, snow, sky obby, racetrack, stadium, runway, farm, prison, ruined city, magic school
- **14 creatures** (cat, dog, bunny, dragon, unicorn, slime, monster, ghost, robot, golem, zombie, dinosaur, shark, race car), and a **poseable Roblox character**: 18 poses, free joints, expressions, 5 hairstyles, 14 outfits, 12 hats, 18 props, colors from a Roblox user
- **3D lettering**, badges, HUD bars, 22 effects, 12 color grades
- **Your own pictures**: game screenshots, PNG, `.glb`/`.obj` models, official Roblox avatars and items
- 1920×1080, 512×512 and 1080×1920
- A check for known defects (back turned, face covered, title too small, overlaps). A score of 100 means "no known defect", not "good": the last look is yours

## A small model is enough

The same four requests, given to **Claude Haiku 5.5** with version 9.0 (left) and version 9.1 (right), with no help and no retouching:

![Same model, same requests: 9.0 on the left, 9.1 on the right](docs/media/small-model-9.1.jpg)

With 9.0 the model understood the request but did not find the parts: a factory had to do as a prison, a monster painted green as a zombie. Now the program reads the kind of game from the sentence and brings the place, the costume and the enemies: the model only has to look and, if needed, correct.

One image per request, so take it as an example, not as a statistic.

## For agent developers

27 MCP tools and a CLI with the same functions: see [AGENTS.md](./AGENTS.md). Server settings are in the [Italian README](./README.md#per-chi-sviluppa-agenti).

---

[MIT](./LICENSE) license. Independent project, not affiliated with Roblox Corporation.
