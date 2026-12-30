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

## 2026-12-05 — Web : protection routes via `proxy.ts` + layouts

- **Décision** : Next.js 16 `src/proxy.ts` vérifie uniquement la présence du cookie de session Better Auth (`getSessionCookie`) pour `/espace-*` et `/admin` ; le contrôle de rôle et d'e-mail vérifié est fait dans chaque layout via `requireSpaceViewer`.
- **Raison** : le proxy tourne en runtime Node sans accès métier lourd ; la source de vérité reste le serveur (layout).

## 2026-12-05 — Onboarding recruteur : champs CDC §7.1

- **Décision** : `POST /onboarding/role` accepte optionnellement `sectorDomainId`, `countryId`, `cityId`, `website` et les persiste sur `Organization` à la création ; `professionalEmailDomain` est dérivé de l'e-mail.
- **Raison** : le formulaire web W10 collecte ces champs ; éviter un second appel PATCH juste après l'onboarding.

## 2026-12-05 — Avertissement webmail recruteur (non bloquant)

- **Décision** : denylist client (`src/lib/webmail.ts`) pour Gmail/Outlook/Yahoo/etc. ; affichage d'un avertissement « vérification manuelle plus longue », sans refus d'inscription.
- **Raison** : CDC §7.1 privilégie l'e-mail pro ; bloquer trop tôt freinerait l'acquisition V1.

## 2026-12-05 — Rate limit OTP Better Auth (fenêtre partagée)

- **Décision** : `emailOTP.rateLimit = { window: 60, max: 5 }` (au lieu de max 1 / 45 s). Le délai « Renvoyer (45 s) » reste appliqué côté UI.
- **Raison** : Better Auth applique la même fenêtre à send **et** verify ; max 1 bloquait les retries et les e2e séquentiels.

## 2026-12-05 — next-intl sans segment `[locale]`

- **Décision** : messages `fr` / `en` + plugin `createNextIntlPlugin` ; locale figée sur `fr` dans `src/i18n/request.ts` ; pas de dossier `app/[locale]` ni middleware i18n pour V1.
- **Raison** : l'anglais est préparé (clés miroir) sans restructurer toutes les routes ; bascule cookie / préfixe reportée.

## 2026-12-05 — Liens App Store / Play Store

- **Décision** : `NEXT_PUBLIC_APP_STORE_URL` et `NEXT_PUBLIC_PLAY_STORE_URL` optionnels ; landing affiche un placeholder tant qu'ils sont vides.
- **Raison** : apps non publiées au lancement web ; configurable sans redeploy de contenu.

## 2026-12-07 — E-mails via Resend

- **Décision** : `RESEND_API_KEY` prioritaire dans `mailer.ts` ; SMTP/Mailpit conservé en secours quand la clé est vide (dev / e2e). `RESEND_API_KEY` obligatoire en `production`.
- **Raison** : délivrance réelle (Gmail, etc.) hors Mailpit ; React Email inchangé ; e2e Playwright reste branché sur Mailpit sans clé Resend.

## 2026-12-07 — SMTP hébergeur afrikvitae.com

- **Décision** : envoi via SMTP `afrikvitae.com:465` (SMTPS), compte `contact@afrikvitae.com` ; Resend laissé optionnel (clé vide = SMTP). Production accepte Resend **ou** SMTP authentifié.
- **Raison** : boîte / DNS déjà chez l’hébergeur ; `MAIL_FROM` aligné sur l’utilisateur SMTP (souvent exigé).

## 2026-12-07 — SMTP TLS rejectUnauthorized

- **Décision** : `SMTP_TLS_REJECT_UNAUTHORIZED=false` en local/hébergeur tant que le certificat Plesk (`CN=Plesk`, expiré) n’est pas renouvelé.
- **Raison** : Nodemailer refuse sinon (`certificate has expired`) ; le port 587 est fermé chez l’hébergeur. À remettre à `true` après renouvellement SSL mail.

## 2026-12-15 — Recherche recruteur web : filtres avancés sans plan

Si l’URL contient des filtres avancés alors que le plan n’a pas `ADVANCED_FILTERS`, on les retire côté serveur avant l’appel à `searchRecruiterTalents` (évite `PLAN_REQUIRED` sur une URL partagée) et l’UI les affiche verrouillés. Les facettes domaine + `q` + disponibilité + pays restent disponibles en Découverte.

## 2026-12-07 — Dashboard admin : agrégats directs, pas de vues matérialisées

- **Décision** : `GET /api/v1/admin/stats` calcule les KPI à la volée (Prisma + SQL `AT TIME ZONE 'Africa/Douala'`). Pas de vue matérialisée / cron de refresh en V1.
- **Raison** : volumes MVP faibles ; simplifie le déploiement. À revisiter si p95 > 300 ms sous charge (index déjà présents sur `createdAt` / `status`).

## 2026-12-07 — Dashboard : « recherches » = apparitions CandidateDailyStat

- **Décision** : la tuile « Apparitions recherche » somme `CandidateDailyStat.appearances` sur la période. Pas d’événement `SearchEvent` tant que la recherche n’incrémente pas un compteur dédié.
- **Raison** : pas de journal de requêtes recherche aujourd’hui ; le proxy reste honnête (libellé UI) et un vrai compteur `TALENT_SEARCHES` est noté au backlog.

## 2026-12-07 — Dashboard : revenus réservés ADMIN+

- **Décision** : `tiles.revenue` et `charts.revenueByMonth` sont `null` pour `MODERATOR` (`canViewRevenue: false`). Les autres KPI restent visibles.
- **Raison** : critère W13 / CDC §37 — un modérateur ne voit pas les finances.

## 2026-12-07 — Admin tarifs sur `/admin/tarifs` (pas `/admin/plans`)

- **Décision** : l'UI W15 « plans et quotas » vit sous `/admin/tarifs` (libellé nav existant). Consultation `ADMIN`+, édition `SUPER_ADMIN`. Chaque mutation crée un `PlanRevision` (snapshot JSON) + `AuditLog`.
- **Raison** : alignement nav /maquette back-office ; le path `/admin/plans` du prompt est un alias conceptuel.

## 2026-12-07 — Codes promo au checkout

- **Décision** : table `PromoCode` (PERCENT|AMOUNT) ; `checkoutBody.promoCode` optionnel ; montant final multiple de 5 ; `redemptionCount` incrémenté à la fulfillment SUCCEEDED (pas à l'init).
- **Raison** : éviter de consommer le quota sur un paiement abandonné.

## 2026-12-07 — Admin lists : pagination offset

- **Décision** : les listes admin (`/admin/users`, `/candidates`, `/organizations`) utilisent `page` (1-based) + `limit` + `total` / `totalPages`, pas le curseur des routes publiques.
- **Raison** : tableaux TanStack avec saut de page et compteur total ; le contrat mobile public reste en curseur.

## 2026-12-07 — Suspendre une organisation

- **Décision** : pas de champ `Organization.status` ; « suspendre » met tous les membres en `User.status = SUSPENDED` (sessions révoquées) et les offres `PUBLISHED` en `SUSPENDED`.
- **Raison** : aligné sur le commentaire existant dans `report.service.ts` ; évite une migration de schéma pour V1.

## 2026-12-07 — TanStack Table v8 pour l'admin

- **Décision** : pin `@tanstack/react-table@8` (pas v9) pour les tableaux admin.
- **Raison** : l'API v9 (`useTable` / features) casse les patterns shadcn DataTable documentés ; v8 suffit pour le rendu serveur paginé.

## 2026-12-15 — Talent Premium mensuel à 5 000 XAF + 1er mois offert

- **Décision** : `TALENT_PREMIUM_MONTHLY` passe de 2 500 à 5 000 XAF ; badge / mention « 1er mois offert » sur landing et `/tarifs`. L’application du mois gratuit au checkout reste en backlog.
- **Raison** : offre commerciale demandée pour la landing.

## 2026-12-15 — Candidat gratuit : lecture des offres sans candidature

- **Décision** : `CANDIDATE_FREE` a `APPLY_TO_OFFERS = 0` et `BROWSE_OFFERS = 1`. La candidature est réservée à Talent Premium (`requireFeature` dans `applyToOffer`). Dérogation volontaire au CDC §29 (« candidature gratuite »).
- **Raison** : différenciation freemium demandée sur la landing (carte Gratuit).

## 2026-12-15 — Hébergement Coolify (Dockerfile standalone)

- **Décision** : déploiement via Coolify en **Build pack Dockerfile** (pas Nixpacks) ; image multi-stage `output: "standalone"` ; `prisma migrate deploy` au démarrage (`RUN_MIGRATIONS`) ; Postgres / S3 / Redis provisionnés comme ressources Coolify séparées ; dépôt Git `yarabyte/AFRIKVITAE-WEB`.
- **Raison** : contrôle de la taille d’image et de Prisma 7 ; aligné sur la stack VPS décrite dans les règles d’architecture.

## 2026-12-21 — Timeout SMTP à l'envoi d'OTP

- **Décision** : le transport Nodemailer a des timeouts de 12 s (`connection` / `greeting` / `socket` / `dns`). Un échec d'envoi OTP renvoie `EMAIL_SEND_FAILED` au lieu de laisser la requête d'inscription sans réponse.
- **Raison** : sur `test.afrikvitae.com`, `POST /api/auth/sign-up/email` crée le compte puis reste bloqué pendant l'envoi SMTP ; le formulaire restait sur « Création… ».

## 2026-12-28 — Lecture du CV par IA (Anthropic)

- **Décision** : `POST /candidate/cv/analyze` envoie le PDF courant à Claude (`ANTHROPIC_CV_MODEL`, défaut `claude-haiku-5-5`, effort `low`, 45 s max) et renvoie des propositions rattachées aux référentiels. Le profil n'est jamais modifié : le candidat valide dans l'app. Sans `ANTHROPIC_API_KEY`, la route répond `UNAVAILABLE`.
- **Accord** : `consent: true` est exigé par l'API et tracé (`CV_AI_CONSENT_GIVEN`) avant l'envoi ; le résultat est tracé (`CV_ANALYZED`) sans contenu du CV.
- **Dates** : une date incomplète (`2016`) est renvoyée telle quelle, jamais complétée.
- **Raison** : accélérer la première complétion du profil tout en gardant le candidat maître de ses données.

## 2026-12-30 — Compatibilité offre par IA (Anthropic)

- **Décision** : `POST /offers/:id/compatibility` compare le profil professionnel et l'offre avec Claude (`ANTHROPIC_CV_MODEL`, effort `low`, 30 s max) et renvoie un avis consultatif. Le `matchScore` par règles et `POST /offers/:id/apply` restent inchangés. Sans `ANTHROPIC_API_KEY`, la route répond `UNAVAILABLE`.
- **Accord** : `consent: true` est exigé au premier appel, puis mémorisé sur `CandidateProfile.offerAiConsentAt` et tracé (`OFFER_AI_CONSENT_GIVEN`). Le résultat `READY` est mis en cache tant que le profil et l'offre n'ont pas changé.
- **Données** : ni nom, ni e-mail, ni téléphone, ni photo, ni PDF du CV. Les journaux ne conservent pas le contenu du profil.
- **Raison** : aider le candidat à juger une offre à l'ouverture, sans transformer le score en droit de candidater.
