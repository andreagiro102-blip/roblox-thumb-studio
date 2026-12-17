#!/usr/bin/env bash
set -euo pipefail

INSTALL_DIR="${BLOXTHUMB_DIR:-$HOME/bloxthumb-studio}"
REPO_URL="${BLOXTHUMB_REPO:-https://github.com/andreagiro102-blip/roblox-thumb-studio.git}"
GLOBAL_LINK=0
SETUP_MCP=0
NO_START=0

for arg in "$@"; do
  case "$arg" in
    --global) GLOBAL_LINK=1 ;;
    --setup-mcp) SETUP_MCP=1 ;;
    --no-start) NO_START=1 ;;
  esac
done

echo ""
echo "=== BloxThumb Studio Installer ==="

if ! command -v node >/dev/null 2>&1; then
  echo "Errore: Node.js 20+ non trovato. Installalo da https://nodejs.org/ o via nvm/brew."
  exit 1
fi

if [ -f "./package.json" ] && grep -q '"bloxthumb-studio"' ./package.json; then
  TARGET_DIR="$(pwd)"
  echo "[1/4] Cartella BloxThumb rilevata: $TARGET_DIR"
else
  TARGET_DIR="$INSTALL_DIR"
  if ! command -v git >/dev/null 2>&1; then
    echo "Errore: git non trovato. Installa git o scarica l'archivio dal repo."
    exit 1
  fi
  if [ -d "$TARGET_DIR/.git" ]; then
    echo "[1/4] Aggiornamento repository in $TARGET_DIR..."
    cd "$TARGET_DIR"
    git pull --ff-only
  else
    echo "[1/4] Clonazione repository in $TARGET_DIR..."
    git clone "$REPO_URL" "$TARGET_DIR"
    cd "$TARGET_DIR"
  fi
fi

echo "[2/4] Installazione dipendenze npm..."
npm install

echo "[3/4] Build Web Studio..."
npm run build

chmod +x ./start.sh ./Start-BloxThumb.command ./bin/bloxthumb.js ./cli.js ./server/mcp.js 2>/dev/null || true

if [ "$GLOBAL_LINK" = "1" ]; then
  echo "[+] Registrazione comando globale 'bloxthumb'..."
  npm link
fi

if [ "$SETUP_MCP" = "1" ]; then
  echo "[+] Configurazione automatica MCP per gli agenti rilevati..."
  node bin/bloxthumb.js setup --all
fi

echo "[4/4] Installazione completata!"
echo "Avvio rapido: ./start.sh oppure 'npm start'"

if [ "$NO_START" = "0" ]; then
  exec node bin/bloxthumb.js start
fi
