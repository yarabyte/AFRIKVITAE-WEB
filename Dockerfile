# syntax=docker/dockerfile:1
# AFRIKVITAE — image production Next.js (standalone) pour Coolify / VPS
# Build pack Coolify : Dockerfile · Port exposé : 3000 · Healthcheck : /api/health/live

ARG NODE_VERSION=22-alpine

# ─── Base ────────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS base
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    PNPM_HOME="/pnpm" \
    PATH="/pnpm:$PATH" \
    HUSKY=0 \
    CI=true
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

# ─── Dependencies ────────────────────────────────────────────────────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# postinstall → prisma generate (schema requis)
RUN pnpm install --frozen-lockfile

# ─── Build ───────────────────────────────────────────────────────────────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Placeholders build-time uniquement (secrets réels = runtime Coolify).
# Requis si le build évalue des modules serveur qui lisent `env`.
ARG NEXT_PUBLIC_APP_STORE_URL=
ARG NEXT_PUBLIC_PLAY_STORE_URL=
ENV NEXT_PUBLIC_APP_STORE_URL=$NEXT_PUBLIC_APP_STORE_URL \
    NEXT_PUBLIC_PLAY_STORE_URL=$NEXT_PUBLIC_PLAY_STORE_URL \
    NODE_ENV=production \
    DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public" \
    BETTER_AUTH_SECRET="build-time-placeholder-secret-min-32-chars" \
    BETTER_AUTH_URL="http://localhost:3000" \
    APP_URL="http://localhost:3000" \
    S3_ENDPOINT="http://127.0.0.1:9000" \
    S3_REGION="us-east-1" \
    S3_BUCKET="afrikvitae" \
    S3_ACCESS_KEY="build" \
    S3_SECRET_KEY="build" \
    S3_FORCE_PATH_STYLE="true" \
    RESEND_API_KEY="re_build_placeholder" \
    MAIL_FROM="AFRIKVITAE <noreply@localhost>" \
    CINETPAY_API_KEY="build" \
    CINETPAY_SITE_ID="build" \
    CINETPAY_SECRET_KEY="build" \
    CINETPAY_MODE="mock" \
    CRON_SECRET="build-cron-secret-16"

RUN pnpm exec prisma generate && pnpm build

# ─── Runner ──────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS runner
RUN apk add --no-cache libc6-compat openssl \
  && addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    RUN_MIGRATIONS=true

# CLI Prisma isolée : prisma.config.ts résout `prisma/config` via NODE_PATH
ENV NODE_PATH=/opt/prisma-cli/node_modules
ENV PATH=/opt/prisma-cli/node_modules/.bin:$PATH
RUN mkdir -p /opt/prisma-cli \
  && cd /opt/prisma-cli \
  && npm init -y >/dev/null \
  && npm install prisma@7.10.1 --omit=dev \
  && chown -R nextjs:nodejs /opt/prisma-cli

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/docker/entrypoint.sh ./entrypoint.sh

RUN chmod +x ./entrypoint.sh && chown nextjs:nodejs ./entrypoint.sh

USER nextjs
EXPOSE 3000

# Liveness only (process up). Readiness db+storage : GET /api/health
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["./entrypoint.sh"]
