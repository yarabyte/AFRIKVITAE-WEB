#!/bin/sh
set -eu

echo "AFRIKVITAE entrypoint — NODE_ENV=${NODE_ENV:-} PORT=${PORT:-3000}"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is not set" >&2
  exit 1
fi

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "Waiting for Postgres…"
  i=0
  until node -e "
    const { URL } = require('url');
    const u = new URL(process.env.DATABASE_URL);
    const net = require('net');
    const socket = net.connect({ host: u.hostname, port: Number(u.port || 5432) }, () => {
      socket.end();
      process.exit(0);
    });
    socket.on('error', () => process.exit(1));
    setTimeout(() => process.exit(1), 2000);
  " 2>/dev/null; do
    i=$((i + 1))
    if [ "$i" -ge 30 ]; then
      echo "ERROR: Postgres unreachable after 60s (check DATABASE_URL / réseau Coolify)" >&2
      exit 1
    fi
    sleep 2
  done
  echo "Postgres is reachable."

  echo "Applying Prisma migrations…"
  # CLI local (/app/node_modules) pour que prisma.config.ts résolve `prisma/config`
  if ! ./node_modules/.bin/prisma migrate deploy; then
    echo "ERROR: prisma migrate deploy failed" >&2
    exit 1
  fi
  echo "Migrations applied."
else
  echo "RUN_MIGRATIONS=false — skipping migrate deploy."
fi

echo "Starting Next.js on 0.0.0.0:${PORT:-3000}…"
exec node server.js
