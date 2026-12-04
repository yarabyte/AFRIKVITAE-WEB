# W11 — Web : espace Candidat

**Phase C** · Prérequis : W10 · Joindre : maquettes `@design/stitch/02-candidat-accueil-offres.html`, `03-candidat-mon-profil.html`, `14-candidat-modifier-profil.html`, `08-candidat-offres-candidatures.html`, `09-messagerie-sollicitations.html`, `15-notifications.html`, `10-parametres-confidentialite.html`, `06-abonnement-mobile-money.html`

---

Construis l'espace candidat web avec le même fonctionnel que l'app mobile. Les pages sont des Server Components qui appellent directement les services (W04-W08) ; les interactions passent par des Server Actions qui réutilisent les schémas Zod de l'API.

## Pages

1. `/espace-candidat` — Accueil (maquette 02) : salutation + nom, badge de disponibilité, `Ville, Pays · Mobilité`, bouton « Modifier », carte de complétude avec barre et conseil + « Compléter », tuiles « Vues recruteurs (30 j) » avec variation et « Apparitions recherche » (verrouillée avec CTA « Talent Premium » si non abonné), « Offres compatibles » (3 cartes + « Tout voir »).
2. `/espace-candidat/profil` — Mon profil (maquette 03) : en-tête photo, titre, badges vérifiés, 3 tuiles (Expérience, Résidence, Disponibilité), « Modifier mon profil », sections Expertise & compétences, Expériences, Formations, Certifications, CV & confidentialité (nom du fichier, date de mise à jour, statut de visibilité, rappel « Vos coordonnées restent masquées sans accord »), Mobilité & opportunités. Bouton « Voir mon profil comme un recruteur » qui affiche les vues `LIMITED` et `FULL` (utilise `projectCandidate`).
3. `/espace-candidat/profil/modifier` (maquette 14) : formulaire découpé en sections ancrées (Identité & photo avec recadrage carré, Titre, Expérience, Disponibilité + date/préavis, Résumé avec compteur, Domaine principal + secondaires, Compétences avec autocomplétion `/skills`, Expériences, Formations, Certifications, Langues + niveau, Localisation ville/pays, Zone de mobilité + pays, Types d'opportunité, Liens portfolio, CV : glisser-déposer PDF, remplacer, supprimer). Upload direct S3 via URL pré-signée avec barre de progression. Sauvegarde par section, indicateur de complétude mis à jour en direct.
4. `/espace-candidat/offres` (maquette 08) : onglets « Mes candidatures (n) » et « Offres ciblées (n) » ; cartes candidature avec statut coloré, date, sous-ligne d'événement, badge « Réponse reçue », actions « Répondre » / « Voir l'offre » ; offres ciblées avec score, raisons du matching au survol, filtres ; `/espace-candidat/offres/[id]` détail + candidature (dialogue : CV courant, message, pièces demandées, confirmation).
5. `/espace-candidat/messages` (maquette 09) : bandeau de confidentialité, « Nouvelle sollicitation » avec « Ignorer » / « Accepter l'échange » / menu « Bloquer cette organisation » et « Signaler », liste des discussions, vue conversation en panneau (desktop deux colonnes), envoi, polling 10 s, marquage lu.
6. `/espace-candidat/notifications` (maquette 15) : liste groupée par jour, « Tout marquer lu », clic → `deepLink` converti en route web.
7. `/espace-candidat/parametres` (maquette 10) : visibilité (3 interrupteurs + visibilité du CV), notifications par catégorie (push / e-mail), langue, mot de passe & sessions actives (révocation), « Zone sensible » : désactiver ou supprimer le compte (dialogue de confirmation avec code OTP, rappel du droit à l'effacement).
8. `/espace-candidat/premium` : plans Talent Premium (mensuel/annuel) et checkout (voir W12 §5, composant partagé).

## Exigences

- Squelettes de chargement, états vides rédigés (ex. « Aucune candidature pour l'instant. Découvrez les offres compatibles avec votre profil. »), erreurs avec « Réessayer ».
- Toast de confirmation après chaque enregistrement.
- Tests Playwright : compléter le profil jusqu'à 100 %, téléverser un CV, candidater à une offre, accepter une sollicitation et envoyer un message.

Commit : `feat(web): candidate space`
