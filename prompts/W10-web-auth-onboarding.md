# W10 — Web : connexion, inscription, vérification, onboarding

**Phase C** · Prérequis : W09 · Joindre : `@design/stitch/07-inscription-verification-email.html`, `@design/stitch/13-connexion.html`, `@docs/auth.md`

---

Construis les pages d'authentification du site avec le client Better Auth (`createAuthClient` côté React) et les mêmes schémas Zod que l'API.

## Tâches

1. `/connexion` (maquette 13) : « Bon retour sur AFRIKVITAE », e-mail, mot de passe avec afficher/masquer, « Mot de passe oublié ? », « Se connecter », séparateur « ou continuer avec » + boutons Apple / Google **désactivés** tant que `features.socialLogin` est faux (infobulle « Bientôt disponible »), lien « Créer un compte ». Redirection selon le rôle : candidat → `/espace-candidat`, recruteur → `/espace-recruteur`, admin → `/admin`, rôle absent → onboarding.
2. `/inscription?role=candidat|recruteur` (maquette 07, en 2 étapes avec indicateur « Étape 1 / 2 ») :
   - étape 1 candidat : e-mail, mot de passe (aide « Minimum 8 caractères dont 1 chiffre »), prénom, nom, domaine principal (liste des 8 domaines depuis `/referentials`), case CGU + politique de protection des données (liens) ;
   - étape 1 recruteur : e-mail professionnel, mot de passe, prénom, nom, nom de l'entreprise, secteur, pays, ville, site web (CDC §7.1) ; avertissement si l'e-mail est un webmail grand public (vérification manuelle plus longue) ;
   - étape 2 : saisie du code à 6 chiffres (6 cases, collage géré, auto-validation), « Renvoyer (45 s) » avec compte à rebours, puis appel `onboarding/role` et redirection vers « Compléter mon profil » (candidat) ou la recherche (recruteur).
3. `/mot-de-passe-oublie` : e-mail → code → nouveau mot de passe.
4. Protection des routes : `proxy.ts` (ou `middleware.ts` selon la version de Next.js) pour rediriger les visiteurs non connectés ; contrôle du rôle **côté serveur** dans chaque layout d'espace (pas seulement dans le proxy).
5. Erreurs Better Auth et `VALIDATION_ERROR` traduites en messages français sous les champs ; états de chargement ; bouton désactivé pendant l'envoi.
6. Tests Playwright : inscription candidat complète (code récupéré via l'API Mailpit), connexion/déconnexion, accès refusé à `/admin` pour un candidat.

Commit : `feat(web): authentication and onboarding pages`
