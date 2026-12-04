# W00 — Initialisation du projet Next.js

**Phase A (socle API)** · Prérequis : dépôt vide contenant `docs/`, `design/`, `.cursor/rules/` copiés depuis le kit · Mode Cursor : Agent

---

Initialise le projet **web-afrikvitae** selon `@.cursor/rules/10-stack-architecture.mdc`. Lis d'abord `@docs/cahier-des-charges.md` (sections 1 à 5 et 14) et `@docs/regles-metier.md` pour comprendre le produit ; ne code encore aucune fonctionnalité métier.

## Tâches

1. Crée l'application Next.js (dernière version stable, App Router, TypeScript, `src/`, alias `@/*`, pnpm) **dans le dossier courant** sans écraser `docs/`, `design/`, `.cursor/`.
2. TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`). ESLint (config Next + `@typescript-eslint` strict) + Prettier (+ `prettier-plugin-tailwindcss`). Husky + lint-staged sur pre-commit. Commitlint Conventional Commits.
3. Crée l'arborescence `src/` décrite dans la règle (dossiers vides avec `index.ts` ou `.gitkeep`).
4. `src/env.ts` : validation Zod des variables d'environnement au démarrage (séparer serveur / client). Variables : `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_URL`, `MOBILE_APP_SCHEME` (défaut `afrikvitae`), `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_FORCE_PATH_STYLE`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, `CINETPAY_API_KEY`, `CINETPAY_SITE_ID`, `CINETPAY_SECRET_KEY`, `CINETPAY_MODE` (`mock` | `live`), `CRON_SECRET`, `EXPO_ACCESS_TOKEN` (optionnel), `SENTRY_DSN` (optionnel), `PAYMENTS_ENABLED_IOS` / `PAYMENTS_ENABLED_ANDROID` (booléens, défaut `true`). Fournis `.env.example` commenté en français.
5. `docker-compose.dev.yml` : `postgres` (16+, volume, extensions `unaccent` et `pg_trgm` créées par un script d'init), `minio` + job de création du bucket privé `afrikvitae`, `mailpit` (SMTP 1025, UI 8025). Une base `afrikvitae_test` pour les tests.
6. Scripts `package.json` : `dev`, `build`, `start`, `typecheck`, `lint`, `format`, `test`, `test:watch`, `test:e2e`, `db:migrate`, `db:seed`, `db:reset`, `db:studio`, `openapi:generate`.
7. Vitest configuré (environnement node pour `src/server`, jsdom pour les composants), un test d'exemple sur `src/lib/format.ts` (`formatXAF(45000) === "45 000 FCFA"` ou espace insécable selon le choix documenté) et `formatDateDouala()`.
8. Logger pino (`src/server/logger.ts`) avec `requestId`.
9. Page d'accueil provisoire « AFRIKVITAE — en construction » et route `GET /api/health` (statut base + S3).
10. `docs/decisions.md` et `docs/backlog.md` créés vides avec un en-tête. `README.md` : prérequis, démarrage local (`docker compose -f docker-compose.dev.yml up -d`, `pnpm db:migrate`, `pnpm dev`), liste des scripts.

## Critères d'acceptation

- `pnpm install && docker compose -f docker-compose.dev.yml up -d && pnpm dev` démarre sans erreur ; `/api/health` renvoie `{ status: "ok", db: "ok", storage: "ok" }`.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` passent.
- Lancer l'app sans une variable obligatoire produit un message d'erreur clair listant la variable manquante.

Commit : `chore: bootstrap next.js project with tooling and dev services`
