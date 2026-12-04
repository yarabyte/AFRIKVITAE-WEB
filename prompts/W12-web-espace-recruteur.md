# W12 — Web : espace Recruteur et paiement

**Phase C** · Prérequis : W11 · Joindre : maquettes `@design/stitch/04-recruteur-recherche-talents.html`, `18-recruteur-filtres-avances.html`, `05-recruteur-fiche-talent.html`, `16-recruteur-favoris-shortlist.html`, `11-recruteur-publier-offre.html`, `12-recruteur-offres-publiees.html`, `06-abonnement-mobile-money.html`, `17-recruteur-compte-factures.html`

---

L'espace recruteur est l'endroit où le web apporte le plus (écran large, tableaux). Garde le contenu des maquettes, adapte la mise en page au desktop.

## Pages

1. `/espace-recruteur` — Recherche (maquettes 04 + 18) : barre de recherche, onglets de facettes par domaine avec compteurs, panneau de filtres **latéral** sur desktop (tiroir sur mobile) avec tous les critères de la maquette 18 et « Réinitialiser » / « Afficher 28 talents compatibles », tri (pertinence, expérience, disponibilité). Filtres avancés verrouillés (icône cadenas + `PremiumLock`) si le plan ne les inclut pas. `QuotaBanner` en haut. Grille de `TalentCard` (photo, nom, titre, `Ville, Pays · n ans d'exp.`, disponibilité, score, « Voir la fiche → », étoile favoris). Filtres synchronisés dans l'URL (partageables). Bouton « Enregistrer cette recherche » (plan Pro).
2. `/espace-recruteur/talents/[id]` — Fiche talent (maquette 05) : affichage `LIMITED` ou `FULL` ; en `LIMITED`, les blocs réservés sont floutés avec le texte de la maquette (« Conformément aux règles de confidentialité AFRIKVITAE, le téléchargement du CV et la messagerie directe sont réservés aux comptes Recruteur PME ou Professionnel. ») et CTA « Passer à Recruteur Premium » ; en `FULL` : « Télécharger le CV », « Initier un contact sécurisé » (dialogue message + offre liée), « Ajouter aux favoris », « Signaler ». Si le quota est épuisé : écran paywall clair au lieu de la fiche.
3. `/espace-recruteur/favoris` (maquette 16) : liste/tableau des favoris avec note, liste, actions « Contacter » / « Voir fiche » / retirer.
4. `/espace-recruteur/offres` (maquette 12) : cartes ou tableau des offres avec statut, badges, compteurs, expiration, actions (Gérer, Suspendre, Clôturer, Dupliquer) ; `/offres/nouvelle` et `/offres/[id]/modifier` (maquette 11 : brouillon auto-enregistré, types en segments, tranches d'expérience, domaine, compétences obligatoires/souhaitables, langues, localisation, mode de diffusion avec les deux cartes explicatives « Offre publique ciblée » / « Recherche confidentielle », « Publier l'offre ») ; si le quota d'offres est atteint, proposer « Publication unitaire 20 000 FCFA » ou le changement de formule ; `/offres/[id]` gestion des candidatures en **kanban** par statut (glisser-déposer → `PATCH` statut) + vue tableau filtrable par score, panneau latéral candidat, bouton « Ouvrir une conversation » ; pour une offre confidentielle : vue « Sélection AFRIKVITAE » avec statuts d'accord.
5. `/espace-recruteur/abonnement` (maquette 06) et composant partagé `CheckoutPanel` : cartes des formules (sélection), moyen de paiement « MTN / Orange Money » ou « Carte bancaire », champ numéro Mobile Money avec indicatif +237 et aide « Vous recevrez une demande de confirmation USSD sur votre téléphone », mentions (paiement chiffré, facture automatique, résiliable, ne garantit ni entretien ni recrutement), bouton « Payer 45 000 FCFA » (montant dynamique). Au clic : `checkout` → redirection vers `paymentUrl` ; page `/paiement/retour` qui interroge le statut (polling 3 s, 2 min max) et affiche succès / échec / en attente avec actions.
6. `/espace-recruteur/compte` (maquette 17) : carte organisation (logo, nom, secteur, ville, badge Vérifié / En cours de vérification), abonnement actif (formule, prix, « Renouvellement le … », « Changer de formule », « Résilier »), historique des paiements (tableau : libellé, mois, moyen, n° facture, montant, statut, téléchargement PDF), historique des profils consultés, équipe (plan Pro : inviter, retirer), paramètres de l'organisation, notifications.
7. `/espace-recruteur/messages` et `/espace-recruteur/notifications` : mêmes composants que l'espace candidat, point de vue recruteur.

## Tests Playwright

- Organisation Découverte : 5 fiches puis paywall ; filtres avancés verrouillés.
- Paiement en mode mock : passage en PME puis téléchargement d'un CV.
- Création d'une offre, publication, candidature d'un candidat de démo, déplacement de la candidature en « Entretien ».

Commit : `feat(web): recruiter space and checkout`
