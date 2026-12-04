# W01 — Schéma de données Prisma et jeu de données initial

**Phase A** · Prérequis : W00 · Joindre : `@docs/regles-metier.md`, `@docs/cahier-des-charges.md`, `@design/stitch` (pour les données de démo)

---

Conçois le schéma Prisma complet d'AFRIKVITAE V1 et le seed. C'est la fondation de tout le projet : prends le temps de bien modéliser. Lis `@docs/regles-metier.md` en entier et les sections 6 à 12 et 28 à 37 de `@docs/cahier-des-charges.md`.

## Modèles attendus (adapte les noms si besoin, documente tout écart dans `docs/decisions.md`)

**Auth (format exigé par Better Auth)** : `User` (+ champs ajoutés : `role` enum `CANDIDATE|RECRUITER|MODERATOR|ADMIN|SUPER_ADMIN` nullable tant que l'onboarding n'est pas fait, `status` `ACTIVE|SUSPENDED|DEACTIVATED|DELETED`, `locale` défaut `fr`, `deletedAt`, `lastSeenAt`), `Session`, `Account`, `Verification`. Génère ces tables avec la CLI Better Auth (`npx @better-auth/cli generate`) pour respecter son format exact, puis ajoute nos champs.

**Référentiels** : `Domain` (code `01`…, `nameFr`, `nameEn`, `sortOrder`, `isActive`), `SubDomain`, `Skill` (`slug` unique, `nameFr`, `nameEn`, `subDomainId?`, `isApproved` — les compétences saisies librement par un candidat sont créées non approuvées), `Country` (`iso2`, `nameFr`, `nameEn`, `currency`, `zone` enum `CEMAC|UEMOA|OTHER_AFRICA|INTERNATIONAL`, `phonePrefix`), `City`, `Language`.

**Candidat** : `CandidateProfile` (1-1 `User` ; `firstName`, `lastName`, `headline`, `photoKey`, `primaryDomainId`, `yearsExperience`, `summary`, `countryId`, `cityId`, `availability` enum `IMMEDIATE|NOTICE|UNAVAILABLE|TO_DEFINE`, `noticePeriodDays?`, `availableFrom?`, `mobilityScope` enum `LOCAL|NATIONAL|AFRICA|INTERNATIONAL`, `opportunityTypes` enum[] `EMPLOYMENT|MISSION|CONSULTING|PROJECT|FREELANCE|PARTNERSHIP`, `isActive`, `isSearchable`, `hideExactCity`, `cvVisibility` enum `HIDDEN|PREMIUM_RECRUITERS|ON_ACCEPTED_CONTACT`, `moderationStatus` `PENDING|APPROVED|REJECTED`, `moderationNote?`, `completeness` int, `publishedAt?`, `searchDocument` tsvector `Unsupported` maintenu par trigger SQL), `CandidateSecondaryDomain`, `CandidateSkill` (`isTop` pour l'ordre d'affichage), `Experience`, `Education`, `Certification` (`issuer`, `issuedAt`, `expiresAt?`, `credentialUrl?`), `CandidateLanguage` (`level` enum `BASIC|INTERMEDIATE|FLUENT|NATIVE`), `CandidateMobilityCountry`, `PortfolioLink`, `CandidateDocument` (`kind` `CV|ATTACHMENT`, `storageKey`, `fileName`, `mimeType`, `sizeBytes`, `isCurrent`, `uploadedAt`), `VerificationRequest` (badges `IDENTITY|DIPLOMA|CERTIFICATION|EXPERIENCE`, statut, pièces, `reviewedById`), `CandidateBadge`.

**Recruteur** : `Organization` (`name`, `sectorDomainId`, `countryId`, `cityId`, `website`, `description`, `logoKey`, `professionalEmailDomain`, `verificationStatus` `PENDING|VERIFIED|REJECTED`), `OrganizationMember` (`role` `OWNER|MEMBER`), `ProfileView` (`organizationId`, `viewerUserId`, `candidateId`, `level` `LIMITED|FULL`, `periodKey` ex. `2026-12`, unique sur org+candidat+période pour le décompte), `Favorite` (`organizationId`, `candidateId`, `addedById`, `note?`, `listName` défaut `Shortlist`), `SavedSearch` (critères JSON, `alertEnabled`, `lastRunAt`).

**Offres** : `Offer` (`organizationId`, `createdById`, `title`, `description`, `opportunityType`, `domainId`, `experienceMin`, `experienceMax?`, `qualifications`, `countryId`, `cityId?`, `remote?`, `mobilityScope?`, `startDate?`, `deadline?`, `requiredDocuments` JSON, `diffusionMode` `PUBLIC_TARGETED|CONFIDENTIAL`, `status` `DRAFT|PENDING_REVIEW|PUBLISHED|SUSPENDED|CLOSED|EXPIRED`, `publishedAt`, `expiresAt`, `earlyAccessPremium` bool, `paidByPaymentId?`), `OfferSkill` (`isMandatory`), `OfferLanguage` (`isMandatory`), `Application` (`offerId`, `candidateId`, `cvDocumentId` figé à l'envoi, `coverMessage`, `matchScore`, `matchReasons` JSON, `status` selon §8, `recruiterNote?`, unique offre+candidat), `ApplicationEvent` (historique des statuts, `visibleToCandidate`), `ConfidentialShortlistEntry` (`offerId`, `candidateId`, `status` `PROPOSED|CANDIDATE_ACCEPTED|CANDIDATE_DECLINED|SHARED_WITH_RECRUITER`, `proposedById`).

**Mise en relation** : `ContactRequest` (`organizationId`, `senderId`, `candidateId`, `offerId?`, `isConfidential`, `message`, `status` `PENDING|ACCEPTED|IGNORED|BLOCKED|EXPIRED`, `respondedAt`, `expiresAt`), `Conversation` (`contactRequestId?`, `applicationId?`), `ConversationParticipant` (`lastReadAt`), `Message` (`body`, `senderId`, `createdAt`, `deletedAt?`), `Block` (candidat bloque une organisation), `Report` (`targetType` `CANDIDATE|ORGANIZATION|OFFER|MESSAGE`, `targetId`, `reason` enum, `details`, `status` `OPEN|IN_REVIEW|RESOLVED|DISMISSED`, `handledById`).

**Monétisation** : `Plan` (`code` unique, `audience` `CANDIDATE|RECRUITER`, `nameFr`, `nameEn`, `descriptionFr`, `priceAmount`, `currency`, `interval` `MONTH|YEAR|ONE_TIME|NONE`, `isActive`, `sortOrder`, `isDefaultFree`), `PlanQuota` (`planId`, `key`, `value` int), `Subscription` (`organizationId?` **ou** `candidateUserId?` — contrainte CHECK exactement un, `planId`, `status` `PENDING_PAYMENT|ACTIVE|EXPIRED|CANCELED|SUSPENDED`, `currentPeriodStart`, `currentPeriodEnd`, `cancelAtPeriodEnd`), `Payment` (`provider` `CINETPAY|MOCK`, `transactionId` unique, `subscriptionId?`, `offerId?`, `planId`, `payerUserId`, `amount`, `currency`, `channel` `MOBILE_MONEY|CARD|UNKNOWN`, `operator?` `MTN|ORANGE|…`, `phoneMasked?`, `status`, `providerPayload` JSON, `paidAt?`, `failureReason?`), `Invoice` (`number` unique format `AV-2026-000114` via séquence Postgres, `paymentId`, `pdfKey`, `issuedAt`, données client figées), `UsageCounter` (`subjectType` `ORGANIZATION|USER`, `subjectId`, `quotaKey`, `periodKey`, `count`, unique sur les 4).

**Transverse** : `Notification` (`userId`, `type`, `title`, `body`, `data` JSON, `readAt`, `pushSentAt`, `emailSentAt`), `NotificationPreference` (`userId`, `category`, `push`, `email`), `PushToken` (`token` unique, `userId`, `platform` `IOS|ANDROID`, `deviceName`, `lastUsedAt`), `AuditLog`, `AppSetting` (`key` unique, `value` JSON, `updatedById`).

## Exigences

- Index sur toutes les colonnes de filtre de la recherche talents (domaine, pays, ville, disponibilité, années, `isActive`/`isSearchable`/`moderationStatus`) et index GIN sur `searchDocument` et sur un index trigram (`pg_trgm`) de `headline` / compétences.
- Migration SQL personnalisée : extensions `unaccent` + `pg_trgm`, configuration de recherche `french_unaccent`, fonction + trigger qui recalculent `searchDocument` à partir de headline (poids A), compétences et domaine (B), résumé et expériences (C). Comme les compétences sont dans une autre table, fournis aussi une fonction `refresh_candidate_search_document(candidate_id)` appelée par le service après chaque modification.
- `onDelete` explicites (Cascade pour les sous-entités du profil, Restrict sur les paiements et factures).
- Champs `createdAt`/`updatedAt` partout.

## Seed (`prisma/seed/`, idempotent, `pnpm db:seed`)

1. Référentiels complets de `docs/regles-metier.md` §9 : 8 domaines, 4 à 6 sous-domaines réalistes par domaine, 10 à 20 compétences par domaine (ex. BTP : Ouvrages d'art, AutoCAD / Civil 3D, Gestion de chantier ; IA & Data : Python / PyTorch, NLP & Scoring, MLOps…), pays, villes, langues.
2. Plans et quotas exactement selon `docs/regles-metier.md` §2-3.
3. `AppSetting` par défaut : `matching.weights`, `moderation.*`, `billing.graceDays`, `privacy.*`, `visibility.limitedFields`.
4. Comptes de démo (mot de passe `Demo2026!` documenté dans le README, **seulement** si `NODE_ENV !== "production"`) reprenant les personnages des maquettes : candidats Jean-Paul Kamga (Ingénieur Génie Civil Senior, Douala, 8 ans, disponible immédiatement, mobilité Cameroun/Côte d'Ivoire/Gabon/Sénégal), Dr. Nadine Tchatchoua (Data Scientist & Architecte IA, Yaoundé, 7 ans), Ibrahim Moussa (Consultant Cybersécurité & SOC, Douala, 5 ans, préavis 1 mois) + 30 candidats générés variés ; organisations Sogea-Satom Cameroun (abonnement PME actif), Razel Cameroun, Cabinet AfricSearch (Pro), une organisation en offre Découverte ; offres de la maquette 02, 08 et 12 ; un `SUPER_ADMIN` `admin@afrikvitae.local`.

## Critères d'acceptation

- `pnpm db:reset` (migrate + seed) passe deux fois de suite sans erreur.
- Une requête SQL de test `to_tsquery('french_unaccent', 'genie & civil')` retrouve Jean-Paul Kamga.
- Test d'intégration Vitest qui vérifie le nombre de domaines (8), de plans (7) et la contrainte d'unicité `UsageCounter`.
- `docs/decisions.md` liste les choix de modélisation non triviaux.

Commit : `feat(db): add prisma schema, search triggers and seed data`
