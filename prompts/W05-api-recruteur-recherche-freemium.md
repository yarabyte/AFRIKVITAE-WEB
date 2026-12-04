# W05 — API Recruteur : recherche de talents, freemium, fiche, favoris

**Phase A** · Prérequis : W04 · Joindre : `@design/stitch/04-recruteur-recherche-talents.html`, `@design/stitch/05-recruteur-fiche-talent.html`, `@design/stitch/18-recruteur-filtres-avances.html`, `@design/stitch/16-recruteur-favoris-shortlist.html`, `@docs/regles-metier.md` (§3, §4, §7)

---

C'est le cœur de la valeur d'AFRIKVITAE (CDC §7 et §25) : une recherche multicritère rapide, et un modèle freemium réellement appliqué côté serveur (critère de recette « Freemium »).

## Tâches

1. **Entitlements** `src/server/policies/entitlements.ts` : `getEntitlements(viewer)` → `{ planCode, planName, status, periodEnd, features: Record<key, boolean>, quotas: Record<key, { limit, used, remaining }> }` pour l'organisation (recruteur) ou l'utilisateur (candidat). `consumeQuota(subject, key)` atomique (upsert `UsageCounter` + vérification de la limite dans la même transaction, `SELECT … FOR UPDATE` ou équivalent) ; lève `QUOTA_EXCEEDED`. `requireFeature(key)` lève `PLAN_REQUIRED`. Route `GET /recruiter/entitlements` (sert le bandeau « Offre Découverte · 3/5 vues restantes »).
2. **Projection** `src/server/policies/project-candidate.ts` : `projectCandidate(candidate, { level, viewerEntitlements, hasAcceptedContact })` selon le tableau §4. Retourne des types distincts `TalentCard`, `TalentLimited`, `TalentFull` (schémas Zod de sortie). 100 % de couverture.
3. **Matching** `src/server/services/matching.service.ts` : `scoreCandidate(candidate, criteria)` → `{ score, reasons[] }` selon §7, poids lus dans `AppSetting`. Pour la recherche, les critères sont ceux de la requête ; pour une offre (W06), ceux de l'offre. Fonction pure, testée avec une table de cas.
4. **Recherche** `GET /recruiter/talents/search` dans `talent-search.repository.ts` en SQL paramétré (`Prisma.sql`) :
   - filtres de §7.2 du CDC et de la maquette 18 : `q` (plein texte `french_unaccent` + trigram sur le titre et les compétences), `domainId`, `subDomainId`, `skillIds[]`, `experienceRange` (`1-3`, `3-5`, `5-10`, `10+`), `countryId`, `cityId`, `mobility[]`, `availability[]`, `languageIds[]`, `opportunityTypes[]`, `hasCertification`, `educationLevel` ;
   - conditions de visibilité obligatoires (§4 : actif, recherchable, approuvé, compte actif, non bloqué par ce candidat) ;
   - tri `relevance` (ts_rank + score de matching), `experience`, `availability` ;
   - facettes : compte par domaine (onglets « Tous (142) · IA & Data · Cybersécurité · Disponible » de la maquette 04) ;
   - **freemium** : sans `ADVANCED_FILTERS`, seuls `q`, `domainId`, `availability` et `countryId` sont acceptés (les autres → `PLAN_REQUIRED` avec `details.feature = "ADVANCED_FILTERS"`) ; résultats tronqués à `SEARCH_RESULTS_MAX` avec `total` réel et `truncated: true` ;
   - chaque résultat projeté en `TalentCard` avec `matchScore` et `matchReasons` ; incrément en lot des apparitions (W04 §8) ;
   - cible < 300 ms sur 50 000 profils : ajoute un script `pnpm bench:search` qui génère 50 000 profils dans la base de test et mesure.
5. **Fiche talent** `GET /recruiter/talents/:candidateId` : niveau `FULL` si l'organisation a le plan qui le permet, sinon `LIMITED`. Une première ouverture dans le mois consomme `PROFILE_VIEWS_PER_MONTH` (même en `LIMITED` : c'est la « vue » de la maquette 04). Enregistre `ProfileView`, notifie le candidat de façon agrégée (pas une notification par vue). Renvoie aussi `actions: { canDownloadCv, canContact, isFavorite, contactStatus }` pour que les apps affichent les bons boutons (maquette 05 : « Passer à Recruteur Premium » vs « Initier un contact sécurisé »). Audit `PROFILE_VIEWED_FULL` pour les vues complètes.
6. **CV** `GET /recruiter/talents/:candidateId/cv` : `CV_DOWNLOAD` requis + `cvVisibility` respecté → URL signée 5 min + audit `CV_DOWNLOADED` + événement `CV_VIEWED` sur la candidature éventuelle.
7. **Historique** `GET /recruiter/talents/viewed`.
8. **Favoris** `GET/POST/DELETE /recruiter/favorites` (+ `note`, `listName`) avec quota `FAVORITES_MAX` ; renvoie des `TalentCard`.
9. **Organisation** `GET/PATCH /recruiter/organization` (maquette 17 : nom, secteur, ville, badge « Vérifié »), logo via upload.
10. **Équipe** (plan Pro) `GET/POST/DELETE /recruiter/team` : invitation par e-mail (création de compte recruteur rattaché), limite `TEAM_MEMBERS_MAX`.
11. **Alertes de recherche** `GET/POST/DELETE /recruiter/saved-searches` (feature `SAVED_SEARCH_ALERTS`) ; l'exécution périodique sera un cron en W08.

## Tests

- Matrice freemium : organisation Découverte → 5 fiches OK, 6e → 402 `QUOTA_EXCEEDED` ; rouvrir une fiche déjà vue → pas de décompte ; filtre avancé → 402 `PLAN_REQUIRED` ; résultats tronqués à 20.
- Organisation PME : vue `FULL`, CV téléchargeable si `PREMIUM_RECRUITERS`, refusé si `HIDDEN`.
- Aucune réponse de recherche ni de fiche ne contient les clés `email` ou `phone` (test qui parcourt récursivement le JSON).
- Candidat ayant bloqué l'organisation → absent des résultats et fiche en 404.
- Concurrence : 10 ouvertures simultanées de fiches différentes avec 1 vue restante → une seule réussit.

Commit : `feat(api): talent search, freemium entitlements, talent profile and favorites`
