#!/bin/sh
# Menjalankan D'karyawans (React + Vite + Express) di Replit sebagai PREVIEW.
# Mode non-produksi disengaja: server menolak NODE_ENV=production sampai adapter persistensi produksi disetujui.
set -e
export PORT=3000
export NODE_ENV=development
if [ -z "$SESSION_SECRET" ]; then
  echo "SESSION_SECRET belum diisi di Secrets Replit." >&2; exit 1
fi
if [ -n "$REPLIT_DEV_DOMAIN" ]; then
  export APP_URL="https://$REPLIT_DEV_DOMAIN"
  export ALLOWED_ORIGINS="https://$REPLIT_DEV_DOMAIN,http://localhost:3000,http://127.0.0.1:3000"
fi
[ -d node_modules ] || npm install
exec npx tsx server.ts
