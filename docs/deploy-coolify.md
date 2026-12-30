# Déploiement Coolify (AFRIKVITAE-WEB)

Guide pour héberger **web-afrikvitae** (Next.js standalone + API `/api/v1`) sur [Coolify](https://coolify.io).

## Prérequis sur le serveur Coolify

Services à provisionner **avant** (ou en parallèle) de l’application :

| Service           | Rôle                   | Notes                                                   |
| ----------------- | ---------------------- | ------------------------------------------------------- |
| PostgreSQL 16+    | Base principale        | Extensions `unaccent` + `pg_trgm` (voir ci-dessous)     |
| Stockage S3       | CV / photos            | MinIO / Silo / autre S3-compatible, bucket **privé**    |
| Redis (optionnel) | Rate-limit API partagé | Sinon limite en mémoire processus                       |
| Cron VPS          | Jobs planifiés         | `POST /api/cron/<job>` avec header/secret `CRON_SECRET` |

### Extensions Postgres

Sur la base Coolify, exécuter une fois (superuser ou rôle avec `CREATE`) :

```sql
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

(Équivalent local : `docker/postgres/init-extensions.sh`.)

## Application Coolify

1. **New Resource** → application depuis le dépôt Git  
   `https://github.com/yarabyte/AFRIKVITAE-WEB`
2. **Build pack** : `Dockerfile` (fichier à la racine)
3. **Ports Exposes** : `3000`
4. **Domain** : ex. `https://afrikvitae.com` (proxy TLS Coolify)
5. Healthcheck Coolify : **`GET /api/health/live`** (HTTP 200 = process up).  
   Ne pas utiliser `/api/health` comme healthcheck de déploiement : il exige Postgres **et** S3, et renvoie 503 si le stockage n’est pas prêt → Coolify marque le conteneur _unhealthy_.

Le conteneur écoute sur `0.0.0.0:3000` (`HOSTNAME` / `PORT` dans le Dockerfile). Au démarrage, `docker/entrypoint.sh` attend Postgres, lance `prisma migrate deploy`, puis `node server.js` (désactiver avec `RUN_MIGRATIONS=false` si les migrations sont un job séparé).

Après déploiement, vérifier le readiness complet : `GET /api/health` → `{ "status": "ok", "db": "ok", "storage": "ok" }`.

## Variables d’environnement

Renseigner dans Coolify (onglet Environment). S’inspirer de `.env.example`.

### Runtime (obligatoires)

| Variable                                      | Exemple / contrainte                                                                                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                    | `production`                                                                                                                                                    |
| `APP_URL`                                     | `https://afrikvitae.com` (sans slash final)                                                                                                                     |
| `BETTER_AUTH_URL`                             | Identique à `APP_URL`                                                                                                                                           |
| `BETTER_AUTH_SECRET`                          | ≥ 32 caractères aléatoires                                                                                                                                      |
| `DATABASE_URL`                                | URL Postgres Coolify (réseau interne)                                                                                                                           |
| `S3_ENDPOINT`                                 | URL API S3 (path-style si MinIO)                                                                                                                                |
| `S3_REGION`                                   | ex. `us-east-1`                                                                                                                                                 |
| `S3_BUCKET`                                   | Bucket privé                                                                                                                                                    |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY`             | Credentials                                                                                                                                                     |
| `S3_FORCE_PATH_STYLE`                         | `true` pour MinIO / Silo                                                                                                                                        |
| `MAIL_FROM`                                   | `AFRIKVITAE <contact@…>`                                                                                                                                        |
| `RESEND_API_KEY` **ou** SMTP auth             | En prod : Resend **ou** `SMTP_HOST` + `SMTP_USER` + `SMTP_PASSWORD`                                                                                             |
| `ANTHROPIC_API_KEY`                           | Optionnelle : lecture des CV et compatibilité offre par IA. Vide = saisie manuelle et analyse d'offre indisponible. `ANTHROPIC_CV_MODEL` pour changer de modèle |
| `CINETPAY_API_KEY` / `SITE_ID` / `SECRET_KEY` | Compte CinetPay                                                                                                                                                 |
| `CINETPAY_MODE`                               | `mock` (recette) ou `live`                                                                                                                                      |
| `CRON_SECRET`                                 | ≥ 16 caractères (partagé avec le cron VPS)                                                                                                                      |

### Optionnelles

| Variable                                       | Usage                             |
| ---------------------------------------------- | --------------------------------- |
| `REDIS_URL`                                    | Rate-limit partagé                |
| `SMTP_*` / `SMTP_TLS_REJECT_UNAUTHORIZED`      | Si pas de Resend                  |
| `EXPO_ACCESS_TOKEN`                            | Push mobile                       |
| `SENTRY_DSN`                                   | Erreurs                           |
| `RUN_MIGRATIONS`                               | `false` pour skip migrate au boot |
| `NEXT_PUBLIC_APP_STORE_URL` / `PLAY_STORE_URL` | Liens stores (build-time)         |

### Build-time (`NEXT_PUBLIC_*`)

Les variables `NEXT_PUBLIC_*` sont inlinées au **build**. Dans Coolify, cocher **Available during build** pour :

- `NEXT_PUBLIC_APP_STORE_URL`
- `NEXT_PUBLIC_PLAY_STORE_URL`

Les secrets (`DATABASE_URL`, clés CinetPay, etc.) restent **runtime only** : le Dockerfile fournit des placeholders uniquement pour que `pnpm build` puisse s’exécuter.

## Cron

Sur le VPS (ou ressource cron Coolify), appeler périodiquement les routes protégées, par ex. :

```bash
curl -fsS -X POST "https://afrikvitae.com/api/cron/<job>" \
  -H "Authorization: Bearer $CRON_SECRET"
```

(Adapter le header exact selon l’implémentation des routes `src/app/api/cron`.)

## Checklist première mise en prod

- [ ] Postgres + extensions `unaccent` / `pg_trgm`
- [ ] Bucket S3 privé créé ; credentials dans Coolify
- [ ] Toutes les variables runtime renseignées ; `APP_URL` = domaine public HTTPS
- [ ] Premier déploiement OK ; `/api/health` → `{ "status": "ok", "db": "ok", "storage": "ok" }`
- [ ] Seed référentiels / plans si base vide : one-shot `pnpm db:seed` **hors** image prod (machine de bastion ou job Coolify avec le même `DATABASE_URL`) — ne jamais laisser les comptes démo en production
- [ ] Webhook CinetPay pointant vers `https://…/api/webhooks/cinetpay`
- [ ] Cron VPS configuré avec `CRON_SECRET`
- [ ] Trusted origins Better Auth / CORS cohérents avec le domaine

## Dépannage rapide

| Symptôme                                                                           | Piste                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 502 Coolify                                                                        | Port ≠ 3000, ou process pas sur `0.0.0.0`                                                                                                                                                                                                |
| Build OK, crash au boot                                                            | Variable manquante (`src/env.ts`) — lire les logs conteneur                                                                                                                                                                              |
| Conteneur _unhealthy_, logs « Applying Prisma migrations… » en boucle              | `DATABASE_URL` injoignable, ou healthcheck encore sur `/api/health` → passer à `/api/health/live`                                                                                                                                        |
| Health 503 `db`                                                                    | `DATABASE_URL` / réseau Coolify vers Postgres                                                                                                                                                                                            |
| Health 503 `storage`                                                               | `S3_*` / bucket inexistant                                                                                                                                                                                                               |
| Inscription bloquée sur « Création… », `POST /api/auth/sign-up/email` sans réponse | SMTP injoignable depuis le conteneur (souvent port 465 sortant bloqué) ou `SMTP_TLS_REJECT_UNAUTHORIZED` encore à `true` alors que le certificat Plesk est expiré. Vérifier les logs `Mail send failed`. Alternative : `RESEND_API_KEY`. |
| Migrations échouent                                                                | Droits DDL ; extensions `unaccent`/`pg_trgm` ; ou dump SQL sans table `_prisma_migrations`                                                                                                                                               |
