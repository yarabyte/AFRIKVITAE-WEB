# AFRIKVITAE — Carte de l'API v1 (contrat cible)

> Contrat cible entre le projet **web-afrikvitae** (qui implémente l'API) et le projet **mobile-afrikvitae** (qui la consomme).
> La source de vérité à l'exécution est `GET /api/v1/openapi.json`, généré depuis les schémas Zod. Ce fichier sert de plan.
> Base URL : `https://<domaine>/api/v1`. Auth : cookie de session (web) ou `Authorization: Bearer <token>` (mobile, via Better Auth).

## Conventions

- JSON uniquement, `camelCase`, dates ISO 8601 UTC, montants en entiers (XAF) + `currency`.
- Liste paginée : `?cursor=<id>&limit=20` → `{ items: [...], nextCursor: string | null, total?: number }`.
- Erreur : `{ error: { code: string, message: string, details?: object } }` avec `message` en français lisible par l'utilisateur.
- Codes d'erreur métier : `VALIDATION_ERROR` (422), `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `QUOTA_EXCEEDED` (402), `PLAN_REQUIRED` (402), `RATE_LIMITED` (429), `EMAIL_NOT_VERIFIED` (403), `ACCOUNT_SUSPENDED` (403).
- En-têtes envoyés par le mobile : `X-Client: mobile`, `X-App-Version`, `Accept-Language: fr|en`.

## Auth (Better Auth 1.7 sous `/api/auth/*`)

Détail des flux web / mobile : [`docs/auth.md`](./auth.md).

| Méthode | Route                                        | Rôle                                                                                |
| ------- | -------------------------------------------- | ----------------------------------------------------------------------------------- |
| POST    | `/api/auth/sign-up/email`                    | Inscription (`email`, `password`, `name`, `intendedRole`)                           |
| POST    | `/api/auth/email-otp/send-verification-otp`  | Envoi / renvoi OTP (`type`: `email-verification` \| `forget-password` \| `sign-in`) |
| POST    | `/api/auth/email-otp/verify-email`           | Vérification du code e-mail                                                         |
| POST    | `/api/auth/sign-in/email`                    | Connexion (rate limit 5 / 15 min / IP)                                              |
| POST    | `/api/auth/sign-out`                         | Déconnexion                                                                         |
| POST    | `/api/auth/forget-password/email-otp`        | Demande OTP mot de passe oublié                                                     |
| POST    | `/api/auth/email-otp/request-password-reset` | Alias demande OTP reset                                                             |
| POST    | `/api/auth/email-otp/reset-password`         | Nouveau mot de passe (`email`, `otp`, `password`)                                   |
| GET     | `/api/auth/get-session`                      | Session courante                                                                    |

Mobile : jeton Bearer via en-tête de réponse `set-auth-token` (plugin `bearer`), à renvoyer en `Authorization: Bearer <token>`.

## Commun

OpenAPI 3.1 : `GET /api/v1/openapi.json` (et `public/openapi.json` via `pnpm openapi:generate`). Doc Scalar (dev) : `/api/docs`.

| Méthode   | Route                                                                       | Description                                                                                                             | operationId                                                    |
| --------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| GET       | `/me`                                                                       | Utilisateur, rôle, profil/organisation résumés, entitlements, compteur de notifications non lues                        | `getMe`                                                        |
| POST      | `/onboarding/role`                                                          | Finalise le rôle + crée profil/organisation (`sectorDomainId`/`countryId`/`cityId`/`website` optionnels pour recruteur) | `completeOnboardingRole`                                       |
| GET       | `/referentials`                                                             | Domaines, sous-domaines, pays, villes, langues, enums (avec `ETag`, cache 24 h)                                         | `getReferentials`                                              |
| GET       | `/skills?query=`                                                            | Autocomplétion de compétences (trigram, 20 max)                                                                         | `searchSkills`                                                 |
| POST      | `/uploads/presign`                                                          | URL de téléversement signée (`kind: PHOTO \| CV \| LOGO \| ATTACHMENT \| EVIDENCE`)                                     | `presignUpload`                                                |
| POST      | `/push-tokens`                                                              | Enregistrement du token Expo                                                                                            | `registerPushToken`                                            |
| DELETE    | `/push-tokens/:token`                                                       | Suppression du token Expo                                                                                               | `deletePushToken`                                              |
| GET/PATCH | `/notification-preferences`                                                 | Préférences par catégorie et canal                                                                                      | `getNotificationPreferences` / `updateNotificationPreferences` |
| GET       | `/notifications`                                                            | Centre de notifications (curseur)                                                                                       | `listNotifications`                                            |
| POST      | `/notifications/read-all`                                                   | Tout marquer lu                                                                                                         | `markAllNotificationsRead`                                     |
| POST      | `/notifications/:id/read`                                                   | Marquer une notification lue                                                                                            | `markNotificationRead`                                         |
| POST      | `/reports`                                                                  | Signalement (profil, offre, organisation, message)                                                                      | `createReport`                                                 |
| GET       | `/plans?audience=`                                                          | Plans actifs, prix, avantages                                                                                           | `listPlans`                                                    |
| POST      | `/account/deactivate` · POST `/account/delete` · POST `/account/reactivate` | Désactiver / supprimer (mdp ou OTP) / réactiver                                                                         | `deactivateAccount` / `deleteAccount` / `reactivateAccount`    |

## Candidat (`role = CANDIDATE`)

| Méthode               | Route                                                                                                       | Description                                                                                                                                                                       | Écran      |
| --------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| GET                   | `/candidate/home`                                                                                           | Profil résumé, complétude, conseil, stats 30 j, offres compatibles (3)                                                                                                            | 02         |
| GET/PATCH             | `/candidate/profile`                                                                                        | Profil complet                                                                                                                                                                    | 03, 14     |
| PUT                   | `/candidate/profile/photo`                                                                                  | Associer la photo téléversée                                                                                                                                                      | 14         |
| GET/POST/PATCH/DELETE | `/candidate/experiences[/:id]`                                                                              | Expériences                                                                                                                                                                       | 14         |
| GET/POST/PATCH/DELETE | `/candidate/educations[/:id]`                                                                               | Formations                                                                                                                                                                        | 14         |
| GET/POST/PATCH/DELETE | `/candidate/certifications[/:id]`                                                                           | Certifications                                                                                                                                                                    | 14         |
| PUT                   | `/candidate/skills` · `/candidate/languages` · `/candidate/mobility`                                        | Listes complètes                                                                                                                                                                  | 14         |
| GET/POST/DELETE       | `/candidate/cv`                                                                                             | CV courant (version, date, taille), remplacer, supprimer                                                                                                                          | 03         |
| POST                  | `/candidate/cv/analyze`                                                                                     | Lecture du CV courant par IA (`consent: true` exigé) → `status` `READY` \| `UNREADABLE` \| `UNAVAILABLE` + propositions. Ne modifie pas le profil. 5 / heure                      | onboarding |
| GET                   | `/candidate/cv/download`                                                                                    | URL signée de son propre CV                                                                                                                                                       | 03         |
| GET/PATCH             | `/candidate/visibility`                                                                                     | `isActive`, `isSearchable`, `hideExactCity`, `cvVisibility`                                                                                                                       | 10         |
| GET                   | `/candidate/stats`                                                                                          | Vues, apparitions (détail si Talent Premium)                                                                                                                                      | 02         |
| GET                   | `/candidate/offers?tab=targeted`                                                                            | Offres ciblées avec `matchScore`, `matchReasons`, `total`                                                                                                                         | 02, 08     |
| GET                   | `/offers/:id`                                                                                               | Détail d'une offre (selon diffusion ; auth optionnelle)                                                                                                                           | 08         |
| POST                  | `/offers/:id/apply`                                                                                         | Candidater (CV courant + message + pièces)                                                                                                                                        | 08         |
| POST                  | `/offers/:id/compatibility`                                                                                 | Avis IA consultatif (`consent: true` au premier appel) → `READY` \| `CONSENT_REQUIRED` \| `UNAVAILABLE`. Ne bloque pas la candidature et ne remplace pas `matchScore`. 20 / heure | 08         |
| GET                   | `/candidate/applications` · GET `/candidate/applications/:id` · POST `/candidate/applications/:id/withdraw` | Suivi (sans `recruiterNote`) ; liste enrichie domaine/ville/type                                                                                                                  | 08         |
| GET                   | `/public/offers`                                                                                            | Catalogue public `PUBLIC_TARGETED` (landing / SEO)                                                                                                                                | —          |
| GET                   | `/candidate/contact-requests` · POST `/candidate/contact-requests/:id/{accept\|ignore\|block}`              | Sollicitations (+ `organizationId` pour signalement)                                                                                                                              | 09         |
| GET/POST              | `/candidate/verification-requests`                                                                          | Demande de badge (P1)                                                                                                                                                             | 03         |

## Recruteur (`role = RECRUITER`)

| Méthode         | Route                                                   | Description                                                                                                                                                                                                             | Écran  |
| --------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| GET/PATCH       | `/recruiter/organization`                               | Organisation, statut de vérification                                                                                                                                                                                    | 17     |
| GET             | `/recruiter/entitlements`                               | Plan, quotas restants, fonctionnalités                                                                                                                                                                                  | 04, 05 |
| GET             | `/recruiter/talents/search`                             | Recherche (q, domain, subDomain, skills[], expMin, expMax, country, city, mobility, availability, languages[], opportunityType, education, sort=relevance\|experience\|availability) → cartes `CARD` + facettes + total | 04, 18 |
| GET             | `/recruiter/talents/:candidateId`                       | Fiche talent (`LIMITED` ou `FULL`), consomme le quota si nouvelle                                                                                                                                                       | 05     |
| GET             | `/recruiter/talents/:candidateId/cv`                    | URL signée (premium + consentement)                                                                                                                                                                                     | 05     |
| GET             | `/recruiter/talents/viewed`                             | Historique des fiches consultées                                                                                                                                                                                        | 17     |
| GET/POST/DELETE | `/recruiter/favorites[/:candidateId]`                   | Favoris / shortlist (note, liste) — `FAVORITES_MAX`                                                                                                                                                                     | 16     |
| POST            | `/recruiter/contact-requests`                           | Initier un contact sécurisé (candidat, message, offre liée optionnelle)                                                                                                                                                 | 05, 16 |
| POST            | `/recruiter/applications/:id/conversation`              | Ouvrir une conversation depuis une candidature (sans sollicitation)                                                                                                                                                     | 12     |
| GET/POST        | `/recruiter/saved-searches` · DELETE `/:id`             | Alertes de recherche (Pro, `SAVED_SEARCH_ALERTS`) ; exécution cron en W08                                                                                                                                               | 18     |
| GET/POST        | `/recruiter/offers` · GET/PATCH `/recruiter/offers/:id` | Offres (brouillon, publication) ; liste : `cityNameFr`, `confidentialShortlistCount`, compteurs candidatures / high match                                                                                               | 11, 12 |
| POST            | `/recruiter/offers/:id/{publish\|suspend\|close}`       | Cycle de vie                                                                                                                                                                                                            | 12     |
| GET             | `/recruiter/offers/:id/applications?status=&minScore=`  | Candidatures filtrées                                                                                                                                                                                                   | 12     |
| PATCH           | `/recruiter/applications/:id`                           | Changer le statut (+ note interne)                                                                                                                                                                                      | 12     |
| GET             | `/recruiter/offers/:id/confidential-shortlist`          | Sélection AFRIKVITAE (offres confidentielles)                                                                                                                                                                           | 12     |
| GET/POST        | `/recruiter/team` · DELETE `/recruiter/team/:userId`    | Membres (Pro)                                                                                                                                                                                                           | 17     |

## Messagerie (candidat et recruteur)

| Méthode | Route                                 | Description                                     | Écran |
| ------- | ------------------------------------- | ----------------------------------------------- | ----- |
| GET     | `/conversations`                      | Discussions actives + dernier message + non lus | 09    |
| GET     | `/conversations/:id/messages?cursor=` | Messages                                        | 09    |
| POST    | `/conversations/:id/messages`         | Envoyer                                         | 09    |
| POST    | `/conversations/:id/read`             | Marquer lu                                      | 09    |

Temps réel V1 : polling (TanStack Query, 10 s sur l'écran ouvert, 60 s sur la liste) + notification push. SSE en évolution.

## Paiement et facturation

| Méthode | Route                                                 | Description                                                                                                              | Écran |
| ------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----- |
| POST    | `/billing/checkout`                                   | `{ planCode, channel: MOBILE_MONEY \| CARD, phone?, offerId?, promoCode? }` → `{ paymentId, paymentUrl, transactionId }` | 06    |
| GET     | `/billing/payments/:id`                               | Statut (polling au retour du checkout)                                                                                   | 06    |
| GET     | `/billing/subscription`                               | Abonnement courant (organisation ou candidat)                                                                            | 17    |
| POST    | `/billing/subscription/cancel`                        | Résiliation à l'échéance                                                                                                 | 17    |
| GET     | `/billing/payments` · GET `/billing/invoices/:id/pdf` | Historique (`invoiceId`) et factures PDF                                                                                 | 17    |
| POST    | `/webhooks/cinetpay`                                  | Notification CinetPay (hors `/api/v1`, HMAC + verify)                                                                    | —     |
| POST    | `/api/cron/:job`                                      | Tâches planifiées (`CRON_SECRET`) — voir `docs/crons.md`                                                                 | —     |

## Admin (`/api/v1/admin/*`, rôles MODERATOR+)

Utilisé par le back-office Next.js (Server Components / services partagés ou appels HTTP) ; même contrôle de rôle que l'API publique. Ressources : `stats`, `users`, `candidates`, `organizations`, `moderation/profiles`, `moderation/offers`, `reports`, `verification-requests`, `referentials/*`, `plans`, `subscriptions`, `payments`, `notifications/broadcast`, `settings`, `audit-logs`, `exports`.

| Méthode | Route                         | Description                                                                                 | operationId                |
| ------- | ----------------------------- | ------------------------------------------------------------------------------------------- | -------------------------- |
| GET     | `/admin/stats`                | KPI dashboard (`preset=7d\|30d\|90d\|custom` + `from`/`to`) ; revenus omis pour `MODERATOR` | `getAdminStats`            |
| GET     | `/admin/users`                | Liste utilisateurs (offset `page`/`limit`, filtres rôle/statut/date, recherche)             | `listAdminUsers`           |
| GET     | `/admin/users/export`         | Export CSV UTF-8 BOM (audité)                                                               | `exportAdminUsers`         |
| GET     | `/admin/users/{id}`           | Fiche utilisateur (sessions, notifications, audit lié)                                      | `getAdminUser`             |
| GET     | `/admin/candidates`           | Liste candidats (modération, complétude, badges)                                            | `listAdminCandidates`      |
| GET     | `/admin/candidates/export`    | Export CSV candidats                                                                        | `exportAdminCandidates`    |
| GET     | `/admin/candidates/{id}`      | Fiche candidat (profil, candidatures, sollicitations, signalements)                         | `getAdminCandidate`        |
| GET     | `/admin/candidates/{id}/cv`   | URL signée CV + audit `CV_DOWNLOADED`                                                       | `getAdminCandidateCv`      |
| GET     | `/admin/organizations`        | Liste organisations (vérification, plan, membres, offres)                                   | `listAdminOrganizations`   |
| GET     | `/admin/organizations/export` | Export CSV organisations                                                                    | `exportAdminOrganizations` |
| GET     | `/admin/organizations/{id}`   | Fiche organisation (membres, abo, quotas, paiements, offres, signalements)                  | `getAdminOrganization`     |
| GET     | `/admin/offers`               | Liste offres (statut, recherche, pagination offset)                                         | `listAdminOffers`          |
| GET     | `/admin/offers/export`        | Export CSV offres                                                                           | `exportAdminOffers`        |
| GET     | `/admin/offers/{id}`          | Fiche offre (détail, candidatures)                                                          | `getAdminOffer`            |
