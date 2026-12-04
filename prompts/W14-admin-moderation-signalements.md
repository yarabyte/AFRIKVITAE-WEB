# W14 — Admin : modération, signalements, vérifications, recherches confidentielles

**Phase C** · Prérequis : W13 · Joindre : `@docs/regles-metier.md` (§5, §8), `@docs/cahier-des-charges.md` (§30, §33.2, §36)

---

## Tâches

1. **File de modération des profils** `/admin/moderation/profils` : candidats `PENDING`, vue du profil avec mise en évidence des champs modifiés depuis la dernière validation, actions « Approuver », « Rejeter » (motifs prédéfinis + texte libre envoyé au candidat), « Demander une correction ». Raccourcis clavier (A / R / J / K). Compétences saisies librement à valider : fusionner avec une compétence existante, approuver, renommer, rejeter.
2. **Modération des offres** `/admin/moderation/offres` : offres `PENDING_REVIEW`, aperçu tel que vu par les candidats, approuver / rejeter avec motif / suspendre une offre publiée.
3. **Signalements** `/admin/signalements` : file (cible, type, motif, nombre de signalements, ancienneté), détail avec le contenu signalé (profil, offre, message en contexte), actions : classer sans suite, avertir, masquer le contenu, suspendre le compte, avec notification aux parties concernées et audit. Indicateur « masqué automatiquement » (seuil W07).
4. **Vérifications et badges** `/admin/verifications` (CDC §30) : demandes de vérification (identité, diplôme, certification, expérience) avec pièces (URL signées), checklist de contrôle, décision approuver/refuser ; à l'approbation : `CandidateBadge` avec le **type exact vérifié** (le badge affiche « Identité & Diplôme vérifiés », jamais un « vérifié » générique, conformément au CDC §30), date et vérificateur.
5. **Recherches confidentielles** `/admin/recherches-confidentielles` (CDC §33.2) : offres `CONFIDENTIAL`, outil de présélection = recherche talents complète (réutilise le repository W05, sans quotas) avec score par rapport à l'offre, sélection de candidats → `proposeConfidentialCandidates` (W06), suivi des accords, partage au recruteur. Toutes les opérations journalisées.
6. **Journal d'audit** `/admin/audit` (`ADMIN`+) : tableau filtrable (acteur, action, entité, période), détail JSON, export CSV. Lecture seule.

## Tests

- Rejet d'un profil → notification au candidat avec le motif ; le profil disparaît des recherches.
- Un badge approuvé apparaît dans `/recruiter/talents/:id` avec son type.
- Un candidat proposé dans une recherche confidentielle reçoit une sollicitation confidentielle ; tant qu'il n'a pas accepté, le recruteur ne voit pas son identité dans la sélection (seulement titre, domaine, années, ville).

Commit : `feat(admin): moderation, reports, verifications and confidential searches`
