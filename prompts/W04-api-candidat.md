# W04 — API Candidat : profil, CV, visibilité, compte

**Phase A** · Prérequis : W03 · Joindre : `@design/stitch/02-candidat-accueil-offres.html`, `@design/stitch/03-candidat-mon-profil.html`, `@design/stitch/14-candidat-modifier-profil.html`, `@design/stitch/10-parametres-confidentialite.html`, `@docs/regles-metier.md`

---

Implémente toutes les routes candidat de la section « Candidat » de `@docs/api-v1-endpoints.md` sauf offres, candidatures et sollicitations (W06-W07). Lis les quatre maquettes jointes : chaque champ qu'elles affichent doit être fourni par l'API.

## Tâches

1. `src/server/services/candidate-profile.service.ts` : lecture complète, mise à jour partielle (schéma Zod `UpdateCandidateProfileInput`), CRUD expériences / formations / certifications, remplacement des listes compétences (avec création de compétence non approuvée si saisie libre) / langues / pays de mobilité / domaines secondaires, photo (`confirmUpload` puis suppression de l'ancienne).
2. **Complétude** `src/server/policies/completeness.ts` : calcul selon `docs/regles-metier.md` §6, renvoie `{ score, missing: [{ block, weight, hintFr }] }` ; recalcul et stockage à chaque modification. Le `hint` le plus lourd alimente le message de la maquette 02.
3. **Modération auto** à chaque modification significative : selon `moderation.candidateAutoApprove` et le seuil de complétude, passe en `APPROVED` ou `PENDING` ; notifie le candidat au changement de statut.
4. Après chaque modification : `refresh_candidate_search_document(id)`.
5. **CV** : `GET /candidate/cv` (version courante : nom, taille, `uploadedAt` → « Mis à jour le 18 nov. 2026 »), `POST /candidate/cv` (confirme l'upload, passe l'ancien en `isCurrent=false`, garde 3 versions max), `DELETE /candidate/cv`, `GET /candidate/cv/download` (URL signée de son propre CV).
6. **Visibilité** `GET/PATCH /candidate/visibility` : `isActive` (« Profil actif dans l'annuaire »), `isSearchable` (« Apparaître dans les recherches recruteurs »), `hideExactCity` (« Masquer la ville exacte »), `cvVisibility`. Notification « Profil activé / désactivé ».
7. **Accueil** `GET /candidate/home` : bloc identité (prénom, nom, photo URL signée courte, disponibilité, `Ville, Pays · Mobilité <zone>`), complétude + conseil, stats 30 jours (`profileViews30d`, variation en % vs 30 j précédents, `searchAppearances30d` renvoyé seulement si entitlement `VISIBILITY_STATS`, sinon `null` + `locked: true`), nombre de notifications non lues, et `compatibleOffers: []` (rempli en W06 — laisse un TODO typé).
8. **Statistiques** : enregistre une apparition quand un candidat figure dans une page de résultats (sera appelé par W05 ; crée ici la table/le compteur agrégé journalier `CandidateDailyStat { candidateId, date, appearances, views }` et le service d'incrément en lot).
9. **Compte** : `POST /account/deactivate` (profil invisible, sessions conservées), `POST /account/reactivate`, `POST /account/delete` (confirmation par mot de passe ou code OTP ; soft delete immédiat : `status=DELETED`, retrait des recherches, révocation des sessions et tokens push, e-mail de confirmation ; la purge définitive est un cron écrit en W08). Audit de chaque action.
10. Toutes les routes avec `defineRoute`, rôle `CANDIDATE`, documentées OpenAPI.

## Tests

- Mise à jour profil → complétude recalculée et conseil correct (ex. profil sans certification → conseil certification).
- Un candidat ne peut ni lire ni modifier l'expérience d'un autre (404).
- CV : upload, remplacement (3 versions max), suppression, téléchargement de son propre CV.
- `hideExactCity` n'altère pas les données stockées.
- Suppression de compte : le candidat disparaît de la requête de recherche brute.

## Critères d'acceptation

- Toutes les données visibles sur les maquettes 02, 03, 14 et 10 (partie candidat) sont disponibles via l'API.
- Couverture ≥ 80 % sur `candidate-profile.service.ts` et 100 % sur `completeness.ts`.

Commit : `feat(api): candidate profile, cv, visibility and account endpoints`
