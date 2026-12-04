# W06 — API Offres, candidatures et diffusion ciblée

**Phase A** · Prérequis : W05 · Joindre : `@design/stitch/11-recruteur-publier-offre.html`, `@design/stitch/12-recruteur-offres-publiees.html`, `@design/stitch/08-candidat-offres-candidatures.html`, `@design/stitch/02-candidat-accueil-offres.html`, `@docs/cahier-des-charges.md` (§31 à §33), `@docs/regles-metier.md` (§5, §7, §8)

---

Implémente le module « Offres et candidatures » (CDC §31), le matching simple appliqué aux offres (§32) et les deux modes de diffusion (§33).

## Tâches

1. **Offres recruteur** `offer.service.ts` + routes `GET/POST /recruiter/offers`, `GET/PATCH /recruiter/offers/:id`, `POST /recruiter/offers/:id/{publish|suspend|close}` :
   - champs de la maquette 11 et du CDC §31 (intitulé, description, type, expérience, domaine, compétences obligatoires/souhaitables, langues, localisation, mobilité, dates, pièces demandées, mode de diffusion) ;
   - machine d'états stricte §8 (transitions interdites → `CONFLICT`) ; `publish` → `PENDING_REVIEW` si `moderation.offerRequiresReview` et organisation non vérifiée, sinon `PUBLISHED` avec `expiresAt` (défaut 30 jours, paramètre) ;
   - quota `JOB_POSTS_ACTIVE_MAX` ; au-delà, l'API renvoie `402 PLAN_REQUIRED` avec `details.alternatives = ["JOB_POST_SINGLE", "RECRUITER_SME"]` pour proposer la publication unitaire (le paiement arrive en W08 : prévois `offer.paidByPaymentId`) ;
   - liste « Mes offres publiées » (maquette 12) avec, par offre : statut, badge `Active`/`Confidentielle`, nombre de candidatures, nombre de profils à 90 %+ de match, « Expire dans 21 j ».
2. **Diffusion ciblée** : à la publication d'une offre `PUBLIC_TARGETED`, calcule les candidats compatibles (score ≥ 80, visibles) en tâche asynchrone (fonction de job appelée sans bloquer la réponse, ou file simple en base `JobQueue` traitée par cron) et envoie la notification « Offre compatible à 94 % » : immédiate pour Talent Premium, regroupée dans le récap quotidien pour les autres (§10). Les offres `earlyAccessPremium` ne sont visibles des candidats gratuits qu'après 48 h (paramètre).
3. **Recherche confidentielle** : une offre `CONFIDENTIAL` n'apparaît jamais dans les listes candidats ni dans la page publique. Routes admin à créer en W15 ; ici : service `proposeConfidentialCandidates(offerId, candidateIds, adminId)` qui crée des `ConfidentialShortlistEntry` + une `ContactRequest` confidentielle par candidat (« Recherche confidentielle · Cabinet AfricSearch » de la maquette 09) ; quand un candidat accepte, l'entrée passe en `CANDIDATE_ACCEPTED` puis `SHARED_WITH_RECRUITER`. `GET /recruiter/offers/:id/confidential-shortlist` (« 3 experts présélectionnés par AFRIKVITAE en attente d'accord »).
4. **Côté candidat** : `GET /candidate/offers?tab=targeted` (offres publiées compatibles, triées par score, avec `matchScore` et `matchReasons`, filtres type/domaine/ville), `GET /offers/:id` (détail, contrôle de diffusion), `POST /offers/:id/apply` (CV courant obligatoire si l'offre l'exige, message, pièces complémentaires via upload ; calcule et fige `matchScore`; confirmation de réception par notification + e-mail ; `CONFLICT` si déjà candidaté), `GET /candidate/applications` (onglet « Mes candidatures (3) » : libellé de statut côté candidat selon §8, date d'envoi, sous-ligne d'événement « CV PDF consulté », badge « Réponse reçue » si un message recruteur existe), `GET /candidate/applications/:id`, `POST /candidate/applications/:id/withdraw`.
5. Complète `GET /candidate/home` : `compatibleOffers` = 3 meilleures offres (maquette 02 : domaine, intitulé, `Entreprise · Ville · Type`, « 94 % match », extrait, « Publiée il y a 2 j », action `apply` ou `view`).
6. **Côté recruteur** : `GET /recruiter/offers/:id/applications?status=&minScore=&sort=` (projection `TalentCard` du candidat + statut + score), `PATCH /recruiter/applications/:id` (statut + note interne ; crée un `ApplicationEvent` visible ou non du candidat selon §8 ; notifie le candidat). Passer une candidature en `INTERVIEW` propose d'ouvrir une conversation liée (W07).
7. **Page publique** : service `listPublicOffers()` (offres `PUBLIC_TARGETED` publiées, sans données sensibles de l'organisation si celle-ci le souhaite) pour la landing et le SEO (W09).
8. Jobs (logique seulement, déclenchement en W08) : expiration des offres (`EXPIRED` + notification au recruteur 3 jours avant).

## Tests

- Transitions d'états autorisées et interdites.
- Offre confidentielle invisible dans toutes les routes candidat et publiques.
- Candidature en double → 409 ; candidature sur offre non publiée → 404.
- Score figé à la candidature même si le profil change ensuite.
- Le candidat ne voit jamais `recruiterNote` ni les événements internes.

Commit : `feat(api): offers lifecycle, targeted diffusion, confidential search and applications`
