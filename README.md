<div align="center">

# BloxThumb Studio

**Scrivi il titolo del tuo gioco Roblox e una frase. Esce la copertina: mondo, personaggio, nemici e titolo, già in posa.**

[![Test](https://github.com/andreagiro102-blip/roblox-thumb-studio/actions/workflows/tests.yml/badge.svg)](https://github.com/andreagiro102-blip/roblox-thumb-studio/actions/workflows/tests.yml)
[![Versione](https://img.shields.io/badge/versione-9.1.0-00a8e8)](./package.json)
[![Licenza MIT](https://img.shields.io/badge/licenza-MIT-22c55e)](./LICENSE)

**[Provalo nel browser](https://andreagiro102-blip.github.io/roblox-thumb-studio/)** · [Installa](#installazione) · [Per gli agenti](./AGENTS.md) · [English](./README.en.md)

[![Da un titolo e una frase alla copertina](docs/media/demo.webp)](docs/media/presentazione.mp4)

[Guarda il video completo, con la musica (41 secondi)](docs/media/presentazione.mp4)

</div>

- **La fai tu o il tuo agente AI.** Scrivi titolo e frase nell'editor, oppure chiedi la copertina ad Antigravity, Claude Code, Codex o Cursor.
- **Ogni pezzo si ritocca.** Mondo, personaggio, creature e titolo restano livelli separati: cambi una posa o una parola senza rifare tutto.
- **Niente immagini generate dall'AI.** Tutto quello che vedi qui è disegnato dal motore 3D del progetto. Gratis e con il codice aperto.

## Dodici giochi, dodici frasi

![Dodici copertine fatte con BloxThumb](docs/media/covers.jpg)

Ognuna nasce da un titolo e una frase, senza ritocchi. Da «escape from the prison without being caught by police», per esempio, il programma ha scelto da solo il carcere, la tuta arancione e la fuga.

Riconosce i generi più giocati, in italiano e in inglese: obby, corse, calcio, zombie, fattoria, pesca, prigione, supereroi, moda, scuola di magia, anime, tycoon, animaletti, horror, dinosauri. Ogni genere ha il suo posto, il suo costume e i suoi nemici, e il personaggio cambia da un gioco all'altro.

## Installazione

Serve [Node.js 20 o successivo](https://nodejs.org/).

| | |
| :--- | :--- |
| **Senza terminale** | Doppio clic su `Start-BloxThumb.bat` (Windows) o `Start-BloxThumb.command` (macOS) |
| **Con il terminale** | `npm install` e poi `npm start` |
| **Docker** | `docker compose up -d`, poi apri `http://127.0.0.1:3847`. Nel container non c'è Chrome: tieni aperta la pagina mentre lavora l'agente |

### Collega il tuo agente

Nello studio, pannello **Agenti AI**, premi **Collega** accanto ad Antigravity, Claude Code, Codex o Cursor. Oppure:

```bash
npm run setup -- --all
```

Poi scrivi all'agente, con parole tue:

> Fammi una copertina per il mio gioco *Pet Paradise*, un simulatore dove collezioni animali rari. Poi anche l'icona.

Se tieni aperto lo studio, vedi la copertina cambiare dal vivo. Se è chiuso, l'agente lo avvia da solo e disegna in un Chrome nascosto (serve Chrome, Edge o Chromium). Senza scheda grafica funziona lo stesso, ma una copertina può richiedere 20 secondi o più.

## L'editor

![L'editor di BloxThumb](docs/media/studio-ui.jpg)

Puoi anche fare tutto a mano: trascina, ruota in 3D, incolla uno screenshot con `Ctrl+V`, scontornalo, apri i comandi con `Ctrl+K`, guarda come appare tra le altre copertine nella pagina di Roblox.

## Cosa c'è dentro

- **22 mondi 3D**, di giorno, al tramonto o di notte: vulcano, prato, caramelle, corridoio infestato, città al neon, giungla, isola, spazio, caveau, dojo, arena, fabbrica, negozi, neve, obby nel cielo, pista da corsa, stadio, passerella, fattoria, prigione, città in rovina, scuola di magia. Un numero diverso dà una disposizione diversa.
- **14 creature**: gatto, cane, coniglio, drago, unicorno, slime, mostro, fantasma, robot, golem, zombie, dinosauro, squalo, auto da corsa.
- **Personaggio Roblox in 3D** con 18 pose, articolazioni libere, espressioni, 5 capigliature, 14 completi (pilota, calciatore, contadino, carcerato, supereroe, abito da sera…), 12 cappelli e 18 oggetti in mano. Può prendere i colori da un utente Roblox.
- **Scritte 3D** con 11 caratteri, curve e riempimenti (oro, lava, ghiaccio, neon…), più etichette, barre HUD, 22 effetti e 12 gradazioni di colore.
- **Le tue immagini**: screenshot del gioco, PNG, modelli `.glb` e `.obj`, avatar e oggetti ufficiali Roblox. Uno screenshot vero come sfondo batte qualunque mondo generato.
- **Tre formati**: copertina 1920×1080, icona 512×512, verticale 1080×1920.
- **Controllo dei difetti**: personaggio di spalle, volto coperto, titolo troppo piccolo, scritte sovrapposte. 100 punti significano «nessun difetto noto», non «bella»: l'ultimo sguardo è il tuo.

## Basta anche un modello piccolo

Le stesse quattro richieste a **Claude Haiku 5.5**, con la versione 9.0 (a sinistra) e con la 9.1 (a destra), senza aiutarlo e senza ritoccare i risultati:

![Stesso modello, stesse richieste: 9.0 a sinistra, 9.1 a destra](docs/media/small-model-9.1.jpg)

Con la 9.0 il modello capiva la richiesta ma non trovava i pezzi: per la prigione doveva adattare una fabbrica, per gli zombie un mostro dipinto di verde. Ora il programma riconosce il genere dalla frase e mette da solo posto, costume e nemici: al modello resta da guardare e, se serve, correggere.

È una prova piccola, un'immagine per richiesta: un esempio, non una statistica. Richieste, comandi e limiti: [docs/prova-modello-piccolo.md](docs/prova-modello-piccolo.md).

## Per chi sviluppa agenti

27 strumenti MCP e una riga di comando con le stesse funzioni. Lo strumento principale è `bloxthumb_create_cover`, che risponde con l'immagine e i difetti trovati; gli altri servono a correggere. Gli errori tornano spiegati (`yaw is in radians: 155 was read as degrees`), così anche un modello debole si corregge da solo. Tutto il resto è in [AGENTS.md](./AGENTS.md).

```bash
node cli.js cover "Pet Paradise" --concept "colleziona animali rari" --creatures unicorn,cat --badge "NEW"
node cli.js pose hero --pose victory-jump --expression excited
node cli.js render --out anteprima.png
node cli.js format icon-1-1
node cli.js export --name icona
```

<details>
<summary>Impostazioni e accesso dalla rete</summary>

| Variabile | Serve a |
| :--- | :--- |
| `PORT` / `HOST` | Porta e indirizzo (predefiniti `3847` e `127.0.0.1`) |
| `BLOXTHUMB_BRIDGE_URL` | Indirizzo dello studio per MCP e riga di comando. Se cambi `PORT` in un solo terminale, qui va lo stesso numero |
| `BLOXTHUMB_DATA_DIR` | Cartella di progetti, immagini caricate ed esportazioni |
| `BLOXTHUMB_CHROME` | Programma da usare come Chrome nascosto |
| `BLOXTHUMB_HEADLESS=0` | Non aprire mai il Chrome nascosto |
| `BLOXTHUMB_NO_SANDBOX=1` | Avvia Chrome senza sandbox. Solo in un container, dove altrimenti non parte |
| `BLOXTHUMB_AUTOSTART=0` | MCP e riga di comando non avviano lo studio da soli |
| `BLOXTHUMB_ALLOWED_ORIGINS` | Altri siti autorizzati a usare il server, separati da virgola |
| `BLOXTHUMB_TOKEN` | Codice di accesso, almeno 16 caratteri. Senza, se `HOST` apre il server alla rete ne viene creato uno nuovo a ogni avvio |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | Facoltative, per generare immagini con `bloxthumb_generate_image` |

Il server risponde solo alle pagine di BloxThumb: un altro sito aperto nel browser non può leggere i tuoi file né comandare gli agenti.

Se apri il server alla rete (`HOST=0.0.0.0` o `docker run -p 3847:3847`) serve un codice di accesso: apri il link `/api/login?token=…` stampato all'avvio (se il codice l'hai scelto tu, inseriscilo nel link al posto di `YOUR_BLOXTHUMB_TOKEN`). Per CLI e MCP imposta lo stesso `BLOXTHUMB_TOKEN` sul server e sul client. Per aprire lo studio da un altro dispositivo aggiungi il suo indirizzo, per esempio `BLOXTHUMB_ALLOWED_ORIGINS=http://192.168.1.10:3847`. Il collegamento non è cifrato: usalo solo su reti fidate.

</details>

<details>
<summary>Com'è fatto il codice</summary>

```text
src/        editor React e motore di disegno (Three.js, Canvas 2D)
  engine/three/worlds/     mondi 3D
  engine/three/            personaggio, creature, modelli importati
shared/     scena, modifiche, regista delle copertine, controllo dei difetti: usati da browser, server e test
server/     bridge locale, server MCP, Chrome nascosto
cli.js      riga di comando
tests/      npm test
```

La versione nel browser senza installazione ha l'editor completo, ma non può collegarsi agli agenti sul tuo computer.

</details>

---

Licenza [MIT](./LICENSE). Progetto indipendente, non affiliato a Roblox Corporation.
