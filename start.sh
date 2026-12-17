#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[BloxThumb] Node.js non trovato. Installa Node.js 20+ da https://nodejs.org/"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[BloxThumb] Installazione dipendenze (prima esecuzione)..."
  npm install
fi

exec node bin/bloxthumb.js start "$@"
