# Décisions techniques

Journal des choix faits lorsque le CDC ou les règles métier laissent une latitude.
Format : date · sujet · décision · raison.

---

## 2026-12-04 — Format monétaire XAF

- **Décision** : séparateur de milliers = espace fine insécable U+202F (`Intl.NumberFormat('fr-FR')`), suffixe ` FCFA`.
- **Exemple** : `45 000 FCFA`.
- **Raison** : aligné sur la typographie française et le CDC / règles métier ; `tabular-nums` côté UI.

## 2026-12-04 — Prisma ORM 7

- **Décision** : Prisma 7 avec `prisma.config.ts`, generator `prisma-client`, output `src/generated/prisma`, adapter `@prisma/adapter-pg` + `pg`.
- **Raison** : configuration recommandée par la doc Prisma 7 (URL hors `schema.prisma`, driver adapter obligatoire).

## 2026-12-04 — Port PostgreSQL local

- **Décision** : exposer Postgres Docker sur le port hôte **15432** (`DATABASE_URL` …`@localhost:15432/…`).
- **Raison** : 5432/5433 sont souvent déjà pris par un PostgreSQL Homebrew / système.

## 2026-12-04 — Image stockage S3 en local

- **Décision** : `pgsty/silo` à la place de `minio/minio` ; création du bucket via `amazon/aws-cli` (plus `minio/mc`).
- **Raison** : images MinIO CE retirées de Docker Hub / Quay (sept. 2026). Silo reste compatible S3 / variables `MINIO_*`.

## 2026-12-05 — Auth Better Auth : enums Prisma pour `role` / `status`

- **Décision** : tables `user` / `session` / `account` / `verification` générées via CLI Better Auth (`@@map`), puis `role` et `status` typés en enums Prisma (`UserRole`, `UserStatus`) au lieu de `String?`.
- **Raison** : contraintes métier fortes et requêtes typées ; les `additionalFields` Better Auth restent compatibles (valeurs string identiques).

## 2026-12-05 — `searchDocument` tsvector + `refresh_candidate_search_document`

- **Décision** : colonne `Unsupported("tsvector")` sur `CandidateProfile` ; config `french_unaccent` ; triggers sur profil / compétences / expériences ; fonction SQL `refresh_candidate_search_document(id)` pour les services.
- **Raison** : poids A/B/C exigés, compétences hors table profil, recherche accent-insensitive (`génie` ↔ `genie`).

## 2026-12-05 — Subscription sujet XOR

- **Décision** : `organizationId` **ou** `candidateUserId` exclusifs via contrainte CHECK SQL `subscription_subject_xor` (pas exprimable en Prisma seul).
- **Raison** : un abonnement est soit org recruteur, soit candidat — jamais les deux.

## 2026-12-05 — Numéros de facture

- **Décision** : séquence Postgres `invoice_number_seq` + fonction `next_invoice_number()` → format `AV-YYYY-NNNNNN` (fuseau Africa/Douala pour l'année).
- **Raison** : unicité et format demandés sans logique applicative fragile.

## 2026-12-05 — Relations Payment ↔ Offer

- **Décision** : `Payment.offerId` (paiement pour une offre) et `Offer.paidByPaymentId` (offre soldée par un paiement) en deux relations Prisma distinctes ; `onDelete: Restrict` sur paiements / factures.
- **Raison** : publication unitaire et abonnement coexistent ; pas de suppression en cascade d'écritures financières.

## 2026-12-05 — Seed démo hors production

- **Décision** : comptes démo + mot de passe `Demo2026!` (hash Better Auth scrypt) uniquement si `NODE_ENV !== "production"`.
- **Raison** : éviter d'exposer des comptes faibles en prod tout en facilitant le parcours maquettes.

## 2026-12-05 — `db:reset` enchaîne le seed (Prisma 7)

- **Décision** : script `db:reset` = `prisma migrate reset --force && prisma db seed`.
- **Raison** : en Prisma 7, `migrations.seed` n'est exécuté que par `prisma db seed` (plus automatiquement après `migrate reset`). Sans cet enchaînement, un reset laisse la base vide.

## 2026-12-05 — Auth : `intendedRole` → `role` via hooks

- **Décision** : le client envoie `intendedRole` à `/sign-up/email` ; un hook `before` refuse `MODERATOR`/`ADMIN`/`SUPER_ADMIN` ; `databaseHooks.user.create.before` écrit `role` (champ `input: false`).
- **Raison** : Better Auth n'autorise pas l'écriture directe des champs `input: false` depuis le body, tout en laissant le serveur les renseigner.

## 2026-12-05 — Abonnement Découverte à l'onboarding

- **Décision** : à `POST /onboarding/role` recruteur, créer un `Subscription` `ACTIVE` sur `RECRUITER_DISCOVERY` avec `currentPeriodEnd` = now + 100 ans (intervalle plan `NONE`).
- **Raison** : le plan gratuit n'a pas de période de facturation ; une borne lointaine évite des crons d'expiration inutiles tout en satisfaisant le schéma.

## 2026-12-05 — Rate limit connexion Better Auth

- **Décision** : `/sign-in/email` limité à 5 requêtes / 15 min ; clé Better Auth = IP (l'e-mail est dans le corps mais pas dans la clé native).
- **Raison** : API Better Auth ne compose pas IP+e-mail nativement ; IP suffit pour V1, raffinement possible via `customStorage` plus tard.

## 2026-12-05 — `defineRoute` enregistre OpenAPI à l'import

- **Décision** : chaque route `/api/v1` passe par `defineRoute`, qui enregistre immédiatement le chemin dans `OpenAPIRegistry` ; `pnpm openapi:generate` et `GET /api/v1/openapi.json` importent `src/server/openapi/routes.ts`.
- **Raison** : impossible d'avoir une route sans documentation ; le mobile peut générer son client depuis `public/openapi.json` versionné.

## 2026-12-05 — Rate limit API + Redis optionnel

- **Décision** : `rate-limiter-flexible` en mémoire par défaut ; Redis si `REDIS_URL` (service Compose sous profile `redis`).
- **Raison** : local simple sans dépendance ; multi-instance prêt sans imposer Redis dès le jour 1.

## 2026-12-05 — Confirmation d'upload côté service

- **Décision** : `confirmUpload(key)` est un service (HeadObject + MIME/taille + `%PDF`) ; seule `POST /uploads/presign` est exposée en V1 W03.
- **Raison** : le CDC liste un seul endpoint presign ; la confirmation sera appelée depuis les flux CV/photo/logo.

## 2026-12-05 — Stats candidat journalières + soft delete

- **Décision** : table `CandidateDailyStat { candidateId, date, appearances, views }` avec upsert SQL ; à la suppression de compte, `searchDocument = NULL` + `status=DELETED` (purge hard en W08).
- **Raison** : agrégats 30 j pour l'accueil ; retrait immédiat de la recherche plein texte sans attendre le cron.

## 2026-12-05 — Période de quota `YYYY-MM` (Africa/Douala)

- **Décision** : `currentPeriodKey()` dans `src/lib/period.ts` formate le mois calendaire Douala en `YYYY-MM` pour `UsageCounter` et `ProfileView.periodKey`.
- **Raison** : règles métier §3 — compteurs mensuels fuseau Africa/Douala, pas UTC.

## 2026-12-05 — Niveau FULL = feature `CV_DOWNLOAD`

- **Décision** : la fiche talent est `FULL` si l'organisation a `CV_DOWNLOAD` (plans SME/Pro), sinon `LIMITED`. Une vue consomme `PROFILE_VIEWS_PER_MONTH` même en LIMITED.
- **Raison** : §4 associe FULL au recruteur premium ; `CV_DOWNLOAD` est le proxy plan déjà seedé.

## 2026-12-05 — Notification agrégée `PROFILE_VIEWED`

- **Décision** : au plus une notification in-app `PROFILE_VIEWED` par jour UTC et par candidat (pas une par vue).
- **Raison** : W05 exige une agrégation ; e-mail en digest (W08).

## 2026-12-05 — Publication d'offre et quota

- **Décision** : dépassement de `JOB_POSTS_ACTIVE_MAX` → `402 PLAN_REQUIRED` avec `details.alternatives = ["JOB_POST_SINGLE","RECRUITER_SME"]` (pas `QUOTA_EXCEEDED`), pour orienter vers publication unitaire (paiement W08 via `paidByPaymentId`).
- **Raison** : W06 / maquette paywall publication.

## 2026-12-05 — Diffusion ciblée fire-and-forget

- **Décision** : à la publication `PUBLIC_TARGETED`, `void notifyCompatibleCandidates(offerId)` sans table `JobQueue` ; expiration dans `src/server/jobs/expire-offers.ts` (cron W08).
- **Raison** : éviter une migration JobQueue pour V1 ; la logique est testable et branchable au cron.

## 2026-12-05 — Early access offres

- **Décision** : AppSetting `offers.earlyAccessHours` (48) ; candidats sans `EARLY_ACCESS_OFFERS` ne voient les offres `earlyAccessPremium` qu'après ce délai.
- **Raison** : CDC §30 / règles §3.

## 2026-12-05 — Changement de formule sans prorata

- **Décision** : un changement de plan = nouveau `POST /billing/checkout` ; pas de calcul de prorata en V1. L'ancien abonnement ACTIVE est annulé à l'activation du nouveau.
- **Raison** : Mobile Money sans prélèvement automatique ; simplicité comptable au lancement.

## 2026-12-05 — Cron job-queue no-op

- **Décision** : le cron `job-queue` reste un no-op ; la diffusion ciblée reste fire-and-forget (décision W06).
- **Raison** : crontab stable sans table JobQueue tant que le volume le permet.
