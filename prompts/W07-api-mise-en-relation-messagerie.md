# W07 — API Mise en relation : sollicitations, messagerie, blocage, signalements

**Phase A** · Prérequis : W06 · Joindre : `@design/stitch/09-messagerie-sollicitations.html`, `@design/stitch/15-notifications.html`, `@docs/cahier-des-charges.md` (§10), `@docs/regles-metier.md` (§8, §10)

---

Le CDC §10 exige une mise en relation « sans exposer inutilement les coordonnées personnelles ». Implémente-la.

## Tâches

1. **Sollicitation** `POST /recruiter/contact-requests` `{ candidateId, message (20–1000 caractères), offerId? }` :
   - exige `MESSAGING` (sinon `PLAN_REQUIRED`), organisation `VERIFIED` si `moderation.recruiterMessagingRequiresVerified`, quota `CONTACT_REQUESTS_PER_MONTH`, candidat visible et non bloquant ;
   - une seule sollicitation `PENDING` par couple organisation/candidat (`CONFLICT` sinon) ;
   - notification au candidat « Nouvelle sollicitation » (push + e-mail) ; expiration à 30 jours (job W08).
2. **Réponse candidat** `GET /candidate/contact-requests?status=PENDING` (maquette 09 : « Nouvelle sollicitation (1) », organisation, ville, poste lié, heure, extrait du message, badge « Recherche confidentielle » si `isConfidential`) et `POST /candidate/contact-requests/:id/{accept|ignore|block}` :
   - `accept` → crée la `Conversation` (participants : le candidat + l'expéditeur ; les autres membres de l'organisation sur plan Pro peuvent y être ajoutés), message initial = message de la sollicitation, notification « Réponse à une demande de contact » au recruteur, et débloque le CV si `cvVisibility = ON_ACCEPTED_CONTACT` ;
   - `ignore` → statut `IGNORED`, pas de notification au recruteur au-delà du statut ;
   - `block` → statut `BLOCKED` + `Block` (organisation) : plus de recherche, de fiche ni de sollicitation possibles.
3. **Messagerie** `GET /conversations` (« Discussions actives » : initiales/logo, nom, dernier message, date relative, non lus), `GET /conversations/:id/messages?cursor=`, `POST /conversations/:id/messages` (texte 1–4000 caractères, rate limit), `POST /conversations/:id/read`. Contrôle strict d'appartenance. Notification push « Nouveau message » (regroupée : une notification par conversation tant que non lue), e-mail récap si non lu après 1 h (job W08).
4. **Détection de fuite de coordonnées** (Privacy by Design) : avant que le candidat ait accepté, aucun message n'est possible ; après acceptation, les deux parties peuvent échanger librement leurs coordonnées. Ajoute seulement un avertissement non bloquant renvoyé dans la réponse si un numéro ou un e-mail est détecté dans le premier message d'un recruteur (`warnings: ["CONTACT_INFO_DETECTED"]`).
5. **Candidature ↔ conversation** : un recruteur peut ouvrir une conversation depuis une candidature (`POST /recruiter/applications/:id/conversation`), sans sollicitation : la candidature vaut consentement.
6. **Signalements** `POST /reports` (cible, motif parmi l'enum, détails) ; un candidat peut signaler une organisation, une offre ou un message ; un recruteur peut signaler un profil. Notification aux modérateurs (in-app admin). Trois signalements ouverts sur une même cible → suspension automatique de la visibilité en attente de modération (paramètre `moderation.autoHideReportThreshold`).
7. **Centre de notifications** : vérifie que tous les événements de §10 implémentés jusqu'ici créent une notification avec `type`, `title`, `body` en français et `data.deepLink` (ex. `afrikvitae://messages/<id>`, `afrikvitae://offers/<id>`) utilisable par l'app mobile pour la navigation au tap.

## Tests

- Recruteur Découverte → 402 à la sollicitation ; PME → OK ; deuxième sollicitation en attente → 409.
- Message impossible avant acceptation ; possible après pour les deux parties ; impossible pour un tiers (404).
- Blocage : l'organisation ne retrouve plus le candidat dans la recherche.
- Chaque notification créée contient un `deepLink` valide.

Commit : `feat(api): secure contact requests, messaging, blocking and reports`
