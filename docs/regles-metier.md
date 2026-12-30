# AFRIKVITAE — Règles métier de référence (V1)

> Ce fichier complète `cahier-des-charges.md`. Le CDC laisse plusieurs points « à définir » (§26 et §40).
> Les valeurs ci-dessous sont des **valeurs par défaut** choisies pour démarrer le développement.
> **Toutes** sont stockées en base (tables `Plan`, `PlanQuota`, `AppSetting`) et modifiables depuis l'admin, sans redéploiement.
> Aucune de ces valeurs ne doit être codée en dur dans l'API ni dans les apps.

## 1. Rôles

| Rôle                 | Code          | Accès                                                                                                 |
| -------------------- | ------------- | ----------------------------------------------------------------------------------------------------- |
| Candidat / Expert    | `CANDIDATE`   | Son profil, ses candidatures, sa messagerie, ses paramètres                                           |
| Recruteur            | `RECRUITER`   | Membre d'une `Organization` (rôle `OWNER` ou `MEMBER`) ; droits selon le plan actif de l'organisation |
| Modérateur           | `MODERATOR`   | Admin limité : modération profils/offres, signalements                                                |
| Administrateur       | `ADMIN`       | Back-office complet sauf paramètres sensibles                                                         |
| Super administrateur | `SUPER_ADMIN` | Tout, y compris tarifs, paramètres, gestion des admins                                                |

Les droits recruteur (gratuit / premium) ne sont **pas** des rôles : ce sont des **entitlements** calculés à partir de l'abonnement actif de l'organisation.

## 2. Plans par défaut (seed)

Montants en XAF (FCFA). Les montants CinetPay en XAF doivent être des multiples de 5.

| Code                     | Audience  | Prix    | Période                | Repris de                            |
| ------------------------ | --------- | ------- | ---------------------- | ------------------------------------ |
| `RECRUITER_DISCOVERY`    | Recruteur | 0       | —                      | CDC §34 « Recruteur Découverte »     |
| `RECRUITER_SME`          | Recruteur | 45 000  | mois                   | Maquette 06 « Recruteur PME »        |
| `RECRUITER_PRO`          | Recruteur | 150 000 | mois                   | Maquette 06 « Recruteur Pro »        |
| `JOB_POST_SINGLE`        | Recruteur | 20 000  | unique, par offre      | Maquette 17 « Publication unitaire » |
| `CANDIDATE_FREE`         | Candidat  | 0       | —                      | CDC §29                              |
| `TALENT_PREMIUM_MONTHLY` | Candidat  | 5 000   | mois (1er mois offert) | Offre commerciale landing            |
| `TALENT_PREMIUM_YEARLY`  | Candidat  | 25 000  | an                     | CDC §34 (fourchette 20–30 k)         |

## 3. Quotas et fonctionnalités par plan (clés `PlanQuota`)

`-1` = illimité, `0` = non inclus. Les compteurs sont **mensuels** (mois calendaire, fuseau Africa/Douala).

| Clé                                                                         | DISCOVERY | SME | PRO |
| --------------------------------------------------------------------------- | --------- | --- | --- |
| `PROFILE_VIEWS_PER_MONTH` (fiches talent ouvertes, vue limitée ou complète) | 5         | -1  | -1  |
| `SEARCH_RESULTS_MAX` (résultats affichés par recherche)                     | 20        | -1  | -1  |
| `ADVANCED_FILTERS` (booléen)                                                | 0         | 1   | 1   |
| `CV_DOWNLOAD` (booléen)                                                     | 0         | 1   | 1   |
| `MESSAGING` (initier un contact)                                            | 0         | 1   | 1   |
| `CONTACT_REQUESTS_PER_MONTH`                                                | 0         | 50  | -1  |
| `FAVORITES_MAX`                                                             | 3         | -1  | -1  |
| `SAVED_SEARCH_ALERTS`                                                       | 0         | 0   | 10  |
| `JOB_POSTS_ACTIVE_MAX`                                                      | 1         | 5   | -1  |
| `TEAM_MEMBERS_MAX` (shortlist équipe)                                       | 1         | 1   | 10  |
| `PRIORITY_SUPPORT`                                                          | 0         | 0   | 1   |

Règles de décompte :

- Rouvrir une fiche déjà consultée dans le mois **ne consomme pas** de quota.
- Le compteur est porté par l'**organisation**, pas par l'utilisateur.
- Le bandeau « Offre Découverte · 3/5 vues restantes » (maquette 04) lit `GET /api/v1/recruiter/entitlements`.
- Quand un quota est atteint, l'API répond `402` avec `code: "QUOTA_EXCEEDED"` et `details.quotaKey` ; les apps affichent le paywall.

Candidat :

| Clé                                                         | CANDIDATE_FREE                      | TALENT_PREMIUM          |
| ----------------------------------------------------------- | ----------------------------------- | ----------------------- |
| `BROWSE_OFFERS` (consultation des offres publiques)         | 1                                   | 1                       |
| `APPLY_TO_OFFERS`                                           | 0                                   | 1                       |
| `VISIBILITY_STATS` (apparitions recherche, détail des vues) | 0 (seul le total des vues sur 30 j) | 1                       |
| `INSTANT_ALERTS`                                            | 0 (récap quotidien)                 | 1                       |
| `PROFILE_DIAGNOSIS`                                         | 0                                   | 1                       |
| `EARLY_ACCESS_OFFERS`                                       | 0                                   | 1 (si l'offre l'active) |

## 4. Visibilité d'un candidat (projection des données)

Toute donnée candidat sortant de l'API passe par **une seule fonction** `projectCandidate(candidate, viewer)` testée unitairement. Trois niveaux :

| Champ                       | `CARD` (résultat de recherche)          | `LIMITED` (recruteur gratuit, fiche ouverte) | `FULL` (recruteur premium)                               |
| --------------------------- | --------------------------------------- | -------------------------------------------- | -------------------------------------------------------- |
| Prénom + nom                | oui                                     | oui                                          | oui                                                      |
| Photo                       | oui                                     | oui                                          | oui                                                      |
| Titre, domaine principal    | oui                                     | oui                                          | oui                                                      |
| Années d'expérience         | oui                                     | oui                                          | oui                                                      |
| Ville                       | oui sauf si `hideExactCity` → pays seul | idem                                         | idem                                                     |
| Disponibilité               | oui                                     | oui                                          | oui                                                      |
| Score de pertinence         | oui                                     | oui                                          | oui                                                      |
| Résumé professionnel        | non                                     | oui                                          | oui                                                      |
| Compétences                 | 3 premières                             | toutes                                       | toutes                                                   |
| Langues, mobilité           | non                                     | oui                                          | oui                                                      |
| Expériences détaillées      | non                                     | intitulé + entreprise seulement              | complètes                                                |
| Formations / certifications | non                                     | intitulés seulement                          | complètes                                                |
| CV PDF                      | non                                     | non                                          | oui **si** `cvVisibility` le permet                      |
| E-mail / téléphone          | **jamais**                              | **jamais**                                   | **jamais** — uniquement via messagerie après acceptation |

`cvVisibility` du candidat :

- `HIDDEN` : jamais transmis.
- `PREMIUM_RECRUITERS` (défaut, maquette 03 « CV visible aux recruteurs Premium ») : téléchargeable par un recruteur premium.
- `ON_ACCEPTED_CONTACT` : seulement après une sollicitation acceptée par le candidat.

Un candidat n'apparaît dans les recherches que si : `isActive = true` **et** `isSearchable = true` **et** `moderationStatus = APPROVED` **et** compte non suspendu **et** organisation du recruteur non bloquée par ce candidat.

Le CV n'est jamais servi par URL publique : URL signée S3, durée 5 min, générée après contrôle des droits, et journalisée (`AuditLog` action `CV_DOWNLOADED`).

## 5. Modération

- Profil candidat : publication **automatique** si complétude ≥ 60 % et aucun mot interdit ; sinon `PENDING`. Paramètre `moderation.candidateAutoApprove` (défaut `true`).
- Offre : publication **après validation** admin pour les organisations non vérifiées, automatique pour les organisations `VERIFIED`. Paramètre `moderation.offerRequiresReview`.
- Organisation recruteur : `PENDING` à l'inscription ; recherche autorisée, mais la messagerie exige `VERIFIED`. Paramètre `moderation.recruiterMessagingRequiresVerified`.

## 6. Complétude du profil (score 0–100)

| Bloc                                    | Poids |
| --------------------------------------- | ----- |
| Photo                                   | 10    |
| Titre + domaine principal               | 10    |
| Résumé (≥ 150 caractères)               | 10    |
| ≥ 3 compétences                         | 10    |
| ≥ 1 expérience                          | 15    |
| ≥ 1 formation                           | 10    |
| ≥ 1 certification                       | 5     |
| Langues                                 | 5     |
| CV PDF                                  | 15    |
| Localisation + mobilité + disponibilité | 10    |

Le message d'aide (maquette 02 « Ajoutez une certification récente pour atteindre 100 % ») désigne le bloc manquant au plus fort poids.

## 7. Matching simple et explicable (V1)

Score sur 100, poids dans `AppSetting matching.weights` :

| Critère                 | Poids défaut | Calcul                                                   |
| ----------------------- | ------------ | -------------------------------------------------------- |
| Domaine                 | 25           | principal = 25, secondaire = 12                          |
| Compétences             | 30           | part des compétences de l'offre présentes dans le profil |
| Expérience              | 15           | dans la fourchette = 15, écart d'une tranche = 7         |
| Localisation / mobilité | 15           | même ville 15, même pays 10, pays dans mobilité 8        |
| Disponibilité           | 10           | immédiate 10, sous délai 6, à préciser 3, indisponible 0 |
| Langues                 | 5            | toutes les langues requises présentes                    |

- Un critère marqué **obligatoire** dans l'offre et non satisfait → score plafonné à 40 et raison affichée.
- L'API renvoie toujours `matchScore` **et** `matchReasons: string[]` (ex. « Domaine principal identique », « 4/5 compétences »).
- Le paiement Talent Premium **n'augmente jamais** le score. Une mise en avant payante, si elle existe un jour, doit être étiquetée « Mis en avant ».
- À l'ouverture d'une offre, `POST /offers/:id/compatibility` peut ajouter un avis IA (`score`, `verdict`, points forts, écarts). Cet avis est consultatif : un score bas ne bloque pas la candidature, et le `matchScore` par règles reste la référence des listes, candidatures et notifications. Le profil envoyé à Anthropic exclut le nom, l'e-mail, le téléphone, la photo et le CV. L'accord est demandé une fois (`offerAiConsentAt`).

## 8. Statuts

Offre : `DRAFT` → `PENDING_REVIEW` → `PUBLISHED` → `SUSPENDED` | `CLOSED` (et `EXPIRED` automatique à `expiresAt`).
Mode de diffusion : `PUBLIC_TARGETED` | `CONFIDENTIAL` (hors catalogue, présélection par AFRIKVITAE, contact après accord du candidat).

Candidature (libellés candidat de la maquette 08) :

| Code          | Libellé candidat  | Visible candidat              |
| ------------- | ----------------- | ----------------------------- |
| `SUBMITTED`   | Reçue             | oui                           |
| `IN_REVIEW`   | En examen         | oui                           |
| `SHORTLISTED` | En examen         | oui (masqué en « En examen ») |
| `INTERVIEW`   | Entretien proposé | oui                           |
| `OFFER`       | Proposition reçue | oui                           |
| `REJECTED`    | Non retenue       | oui                           |
| `HIRED`       | Recrutée          | oui                           |
| `WITHDRAWN`   | Retirée           | oui                           |

Événements de candidature (`ApplicationEvent`, pas des statuts) : `CV_VIEWED` (affiché « CV PDF consulté » en sous-ligne), `MESSAGE_RECEIVED` (badge « Réponse reçue »), `FORWARDED` (« Dossier transmis »), changements de statut. Chaque événement porte `visibleToCandidate`.

Sollicitation (`ContactRequest`) : `PENDING` → `ACCEPTED` (ouvre une conversation) | `IGNORED` | `BLOCKED` (bloque l'organisation). Expire après 30 jours sans réponse.

Abonnement : `PENDING_PAYMENT` → `ACTIVE` → `EXPIRED` | `CANCELED` | `SUSPENDED`. Grâce de 3 jours après l'échéance (`billing.graceDays`) avant passage en `EXPIRED`.

Paiement : `PENDING` → `SUCCEEDED` | `FAILED` | `CANCELED` | `EXPIRED`.

## 9. Référentiels initiaux

- Domaines 01 à 08 (CDC §4), extensibles, avec sous-domaines et compétences.
- Pays au lancement : Cameroun (par défaut), Gabon, Tchad, Congo, Centrafrique, Guinée équatoriale (CEMAC), Côte d'Ivoire, Sénégal, Bénin, Togo, Burkina Faso, Mali, Niger (UEMOA), Nigeria, France, Canada. Chaque pays a son code ISO-2, sa devise et sa zone (`CEMAC`, `UEMOA`, `OTHER_AFRICA`, `INTERNATIONAL`).
- Villes Cameroun : Douala, Yaoundé, Bafoussam, Garoua, Bamenda, Maroua, Ngaoundéré, Bertoua, Ebolowa, Kribi, Limbé, Buea.
- Langues : Français, Anglais, Arabe, Espagnol, Portugais, Allemand, Chinois, Fulfulde, Ewondo, Duala.
- Zones de mobilité : `LOCAL`, `NATIONAL`, `AFRICA` (libellé « Afrique (CEMAC / UEMOA) »), `INTERNATIONAL`.
- Disponibilité : `IMMEDIATE`, `NOTICE` (avec `noticePeriodDays` ou `availableFrom`), `UNAVAILABLE`, `TO_DEFINE`.
- Type d'opportunité : `EMPLOYMENT`, `MISSION`, `CONSULTING`, `PROJECT`, `FREELANCE`, `PARTNERSHIP`.

## 10. Notifications (événement → canaux)

| Événement                                             | In-app | Push                                       | E-mail                    |
| ----------------------------------------------------- | ------ | ------------------------------------------ | ------------------------- |
| Inscription confirmée                                 | oui    | —                                          | oui                       |
| Profil incomplet (J+3, J+10)                          | oui    | oui                                        | oui                       |
| Profil activé / désactivé / validé                    | oui    | oui                                        | oui                       |
| Nouvelle sollicitation                                | oui    | oui                                        | oui                       |
| Réponse à une sollicitation                           | oui    | oui                                        | —                         |
| Nouveau message                                       | oui    | oui                                        | récap si non lu après 1 h |
| Nouvelle candidature (recruteur)                      | oui    | oui                                        | récap quotidien           |
| Changement de statut de candidature                   | oui    | oui                                        | oui                       |
| Offre compatible ≥ 80 %                               | oui    | oui (Premium : immédiat ; gratuit : récap) | récap hebdo               |
| Abonnement : expire dans 3 jours / expiré / renouvelé | oui    | oui                                        | oui                       |
| Échec de paiement                                     | oui    | oui                                        | oui                       |
| Sécurité (nouvelle connexion, mot de passe changé)    | oui    | —                                          | oui                       |

L'utilisateur peut couper push et e-mail par catégorie, sauf les notifications de sécurité et de facturation.

## 11. Données personnelles

- Suppression de compte : soft delete immédiat (profil retiré des recherches), purge définitive des documents S3 et anonymisation à J+30 (`privacy.hardDeleteAfterDays`).
- Désactivation : profil invisible, données conservées, réactivable.
- Conservation des CV d'un compte inactif depuis 24 mois : notification puis suppression (`privacy.inactiveCvRetentionMonths`).
- Journaliser dans `AuditLog` : connexions admin, changements de rôle, consultations FULL, téléchargements de CV, exports, changements de tarifs, suppressions.
