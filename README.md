# BloxThumb Studio

**AI-Native Roblox Thumbnail & Game Icon Studio** — crea thumbnail Roblox ad alto impatto con il codice, usando direttamente i tuoi account **Antigravity**, **Claude Code** e **Codex** (senza API key a consumo!).

## Funzionalità Principali

- **Chat AI Laterale Multi-Provider (Account Usage)**:
  - Rileva e si collega automaticamente alle tue CLI locali autenticate:
    - **Antigravity** (`agy -p --output-format stream-json`)
    - **Claude Code** (`claude -p --output-format stream-json`)
    - **OpenAI Codex** (`codex exec --json`)
  - Modalità **Account Usage (No API Key)** attiva di default: usa l'abbonamento/quota del tuo account Google Antigravity, Claude Pro/Max o ChatGPT/Codex.
  - Streaming in tempo reale, memoria di sessione multi-turno, **Auto-Apply** al canvas e opzione **Allega anteprima visiva**.
- **Motore Codice Roblox (`RbxThumb` SDK)**:
  - Risoluzioni ufficiali Roblox: **1920×1080 (16:9 Thumbnail)**, **512×512 (Game Icon)**, **1280×720**, **1080×1920**.
  - Classi pronte stile front-page Roblox (`.rbx-title`, `.rbx-text-gold`, `.rbx-sunburst`, `.rbx-speedlines`, `.rbx-badge-update`, rim-light glow).
  - Generatori procedurali integrati (`RbxThumb.drawBlockyCharacter`, `RbxThumb.drawPet`, `RbxThumb.drawStuds`, `RbxThumb.drawParticles`).
  - **Import Avatar Roblox Reali**: inserisci qualsiasi username o User ID Roblox — il proxy locale evita errori CORS e permette l'esportazione PNG pulita.
  - **Safe Zones + Roblox Discover Feed Preview**: verifica subito la leggibilità anche in miniatura!
  - **Export PNG nativo** ad alta risoluzione con 1 click.
- **Pronto per GitHub Pages + Local Bridge**:
  - Include workflow `.github/workflows/deploy.yml` per pubblicare la web app su GitHub Pages.
  - Anche quando aperta da GitHub Pages, si collega automaticamente al tuo **Local AI Bridge** (`http://127.0.0.1:3847`) se lo avvii con `npm run bridge`.
- **AI-First Workspace Hot-Reload**:
  - Ogni modifica viene sincronizzata con `thumbnails/active.html`.
  - Apri questa cartella da terminale con Antigravity, Claude Code o Codex (guidati da `AGENTS.md` / `CLAUDE.md`): ogni modifica a `thumbnails/active.html` aggiorna la preview in tempo reale!

---

## Avvio Rapido (Locale)

```bash
npm install
npm run dev
```

Apri `http://localhost:5173` — Web App + Local AI Bridge partono insieme e rilevano automaticamente `agy`, `claude` e `codex`.

### Modalità Produzione / Singolo Processo
```bash
npm run build
npm start
```
Apri `http://127.0.0.1:3847`.

### Uso con GitHub Pages + Local Bridge
1. Fai push del repo su GitHub (branch `main`) e abilita **Settings → Pages → Source: GitHub Actions**.
2. Quando apri la tua web app su `https://<tuo-utente>.github.io/<repo>/`, avvia sul tuo PC:
   ```bash
   npm run bridge
   ```
3. La web app su GitHub Pages si connetterà automaticamente al bridge locale per usare i tuoi account Antigravity, Claude Code e Codex e l'API avatar Roblox!

---

## Requisiti CLI (solo per i provider che vuoi usare)

- **Antigravity**: installa `agy` e accedi con `agy login`
- **Claude Code**: installa `claude` e accedi con `claude login`
- **Codex**: `npm i -g @openai/codex` e accedi con `codex login`
