# web-afrikvitae

Site Next.js, API REST v1 et back-office d’[AFRIKVITAE](https://afrikvitae.com) — mise en relation des expertises africaines et des recruteurs.

## Prérequis

- Node.js LTS (≥ 22 recommandé)
- [pnpm](https://pnpm.io) 9+
- Docker + Docker Compose (services de développement)

## Démarrage local

```bash
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

- Application : [http://localhost:3000](http://localhost:3000)
- Santé : [http://localhost:3000/api/health](http://localhost:3000/api/health) → `{ status, db, storage }`
- PostgreSQL : `localhost:15432` (évite les conflits avec un Postgres local sur 5432/5433)
- Mailpit UI : [http://localhost:8025](http://localhost:8025) (e-mails locaux si `RESEND_API_KEY` est vide)
- Stockage S3 (Silo) : [http://localhost:9001](http://localhost:9001) (`afrikvitae` / `afrikvitae_secret`)

### Comptes de démo (hors production)

Mot de passe commun : `Demo2026!` (uniquement si `NODE_ENV !== "production"`).

| Rôle                        | E-mail                                         |
| --------------------------- | ---------------------------------------------- |
| Super admin                 | `admin@afrikvitae.local`                       |
| Candidat                    | `jean-paul.kamga@demo.afrikvitae.local`        |
| Candidat                    | `nadine.tchatchoua@demo.afrikvitae.local`      |
| Candidat                    | `ibrahim.moussa@demo.afrikvitae.local`         |
| Recruteur (Sogea PME)       | `rh@sogea-satom.demo.afrikvitae.local`         |
| Recruteur (Razel)           | `rh@razel.demo.afrikvitae.local`               |
| Recruteur (AfricSearch Pro) | `consultant@africsearch.demo.afrikvitae.local` |
| Recruteur Découverte        | `owner@startup.demo.afrikvitae.local`          |

## Scripts

| Script                          | Description                               |
| ------------------------------- | ----------------------------------------- |
| `pnpm dev`                      | Serveur de développement Next.js          |
| `pnpm build` / `pnpm start`     | Build production et démarrage             |
| `pnpm typecheck`                | Vérification TypeScript (`tsc --noEmit`)  |
| `pnpm lint`                     | ESLint                                    |
| `pnpm format`                   | Prettier (écriture)                       |
| `pnpm test` / `pnpm test:watch` | Vitest                                    |
| `pnpm test:e2e`                 | Playwright                                |
| `pnpm db:migrate`               | Appliquer les migrations Prisma           |
| `pnpm db:seed`                  | Seed référentiels, plans, settings, démo  |
| `pnpm db:reset`                 | Reset base + migrations + seed (Prisma 7) |
| `pnpm db:studio`                | Prisma Studio                             |
| `pnpm openapi:generate`         | Génération OpenAPI (stub W00)             |

## Déploiement (Coolify)

Image Docker multi-stage (`Dockerfile`, `output: "standalone"`), port **3000**, migrations Prisma au démarrage.

```bash
# Dépôt GitHub
https://github.com/yarabyte/AFRIKVITAE-WEB
```

Dans Coolify : Build pack **Dockerfile**, Ports Exposes **3000**, variables d’environnement d’après `.env.example`. Guide détaillé : [`docs/deploy-coolify.md`](docs/deploy-coolify.md).

## Documentation

- `docs/cahier-des-charges.md` — besoin fonctionnel
- `docs/regles-metier.md` — quotas, visibilité, matching
- `docs/api-v1-endpoints.md` — carte des routes API
- `docs/deploy-coolify.md` — hébergement Coolify / VPS
- `docs/decisions.md` — décisions techniques
- `docs/backlog.md` — idées hors prompt
- `design/` — design system et maquettes Stitch
