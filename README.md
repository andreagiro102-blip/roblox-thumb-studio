<div align="center">

# BloxThumb Studio

**Copertine e icone per giochi Roblox: descrivi il gioco, il tuo agente AI le costruisce, tu ritocchi ogni pezzo.**

[![Test](https://github.com/andreagiro102-blip/roblox-thumb-studio/actions/workflows/tests.yml/badge.svg)](https://github.com/andreagiro102-blip/roblox-thumb-studio/actions/workflows/tests.yml)
[![Versione](https://img.shields.io/badge/versione-9.0.0-00a8e8)](./package.json)
[![Node](https://img.shields.io/badge/Node.js-20%2B-22c55e)](https://nodejs.org/)

[Prova l'editor nel browser](https://andreagiro102-blip.github.io/roblox-thumb-studio/) · [Installazione](#installazione) · [Per gli agenti](./AGENTS.md) · [English](./README.en.md)

![Nove copertine fatte con BloxThumb](docs/media/covers.jpg)

**[Guarda il video (40 secondi)](docs/media/presentazione.mp4)**

</div>

Ogni copertina qui sopra nasce da **un titolo e una frase**, per esempio:

```bash
node cli.js cover "Volcano Escape" --concept "obby dove scappi dalla lava" --export volcano
```

Senza terminale e senza agente è uguale: nella tela vuota dell'editor scrivi titolo e frase e premi **Crea**, anche nella [versione online](https://andreagiro102-blip.github.io/roblox-thumb-studio/).

Mondi, personaggi, creature e scritte escono dal motore 3D del progetto: niente immagini AI, niente modelli scaricati. Restano livelli separati, quindi puoi cambiare posa, titolo o scenario senza rifare tutto.

## Funziona anche con un modello piccolo?

È la domanda da cui è nata la versione 9. Con la 8 un modello piccolo usava già bene lo strumento, ma le immagini erano brutte: omini gialli a mattoncini, bordi luminosi spessi, personaggi appiccicati sullo sfondo. Il limite era il motore di disegno, non il modello, quindi abbiamo rifatto il motore.

Stesse richieste a **Claude Haiku 5.5**, prima con la 8.0 e poi con la 9.0, senza aiutarlo e senza ritoccare i risultati:

![Stesso modello, stesse richieste: 8.0 a sinistra, 9.0 a destra](docs/media/small-model.jpg)

Cosa è cambiato nel disegno:

- **Il mondo illumina il personaggio**, e il personaggio lascia la sua ombra sul terreno. Prima erano due immagini sovrapposte.
- **Ombre morbide, sfondo sfocato e bordi puliti**, perché ogni immagine è la media di decine di passaggi con luci e obiettivo leggermente spostati.
- **Personaggio nuovo**: volto disegnato, capelli, vestiti con spessore, pose più dinamiche. Niente più bordo da adesivo.
- **Titoli** con righe a tutta larghezza e un carattere adatto al mondo.

È una prova piccola, un'immagine per richiesta: mostra la differenza, non è una statistica. Tutte e sei le richieste e i numeri: [docs/prova-modello-piccolo.md](docs/prova-modello-piccolo.md).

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

## Cosa c'è dentro

- **15 mondi 3D** (vulcano, prato, caramelle, corridoio infestato, città al neon, giungla, isola, spazio, caveau, dojo, arena, fabbrica, negozi, neve, obby nel cielo), di giorno, al tramonto o di notte. Un numero diverso dà una disposizione diversa.
- **10 creature** (gatto, cane, coniglio, drago, unicorno, slime, mostro, fantasma, robot, golem).
- **Personaggio Roblox in 3D** con 15 pose, articolazioni libere, espressioni, 5 capigliature, vestiti, cappelli e oggetti in mano. Può prendere i colori da un utente Roblox.
- **Scritte 3D** con 11 caratteri, curve e riempimenti (oro, lava, ghiaccio, neon…), più etichette, barre HUD, 22 effetti e 12 gradazioni di colore.
- **Le tue immagini**: screenshot del gioco, PNG, modelli `.glb` e `.obj`, avatar e oggetti ufficiali Roblox. Uno screenshot vero come sfondo batte qualunque mondo generato.
- **Tre formati**: copertina 1920×1080, icona 512×512, verticale 1080×1920.
- **Controllo dei difetti**: personaggio di spalle, volto coperto, titolo troppo piccolo, scritte sovrapposte. 100 punti significano «nessun difetto noto», non «bella»: l'ultimo sguardo è il tuo.

![L'editor](docs/media/studio-ui.jpg)

Puoi anche fare tutto a mano: trascina, ruota in 3D, incolla uno screenshot con `Ctrl+V`, scontornalo, apri i comandi con `Ctrl+K`, guarda come appare tra le altre copertine nella pagina di Roblox.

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
