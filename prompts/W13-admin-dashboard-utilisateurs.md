# W13 — Admin : tableau de bord KPI, utilisateurs, candidats, recruteurs

**Phase C** · Prérequis : W12 · Joindre : `@docs/cahier-des-charges.md` (§12, §23, §37, §39), `@docs/regles-metier.md` (§1)

---

Construis le back-office `/admin`. Pas de maquette : sobre, dense, shadcn « dashboard », tokens AFRIKVITAE. Accès `MODERATOR`+ contrôlé côté serveur dans le layout **et** dans chaque Server Action. Chaque action admin écrit un `AuditLog`.

## Tâches

1. **Connexion admin** : mêmes identifiants Better Auth, mais 2FA TOTP obligatoire pour `ADMIN` et `SUPER_ADMIN` (plugin `twoFactor` de Better Auth) ; session admin de 8 h max.
2. **Dashboard** `/admin` (CDC §23 et §39) : sélecteur de période (7 j, 30 j, 90 j, personnalisé) ; tuiles : inscriptions candidats, profils complétés à 80 % et 100 %, profils actifs, recruteurs inscrits, organisations vérifiées, abonnements actifs (par plan), revenu du mois (recruteurs / candidats / publications, en FCFA), taux de conversion gratuit → payant (recruteurs, candidats), recherches, fiches consultées, contacts initiés, taux d'acceptation des sollicitations, offres publiées, candidatures par offre, signalements ouverts. Graphiques Recharts : inscriptions par jour, revenus par mois et par segment, répartition des profils par domaine et par pays. Requêtes agrégées optimisées (vues matérialisées rafraîchies par cron si nécessaire, à documenter).
3. **Utilisateurs** `/admin/utilisateurs` : tableau serveur (recherche, filtres rôle/statut/date, tri, pagination, export CSV) ; fiche utilisateur : identité, rôle, statut, sessions, connexions récentes, notifications, journal d'audit lié ; actions : suspendre/réactiver (motif obligatoire, notification), forcer la vérification de l'e-mail, réinitialiser le mot de passe (envoi de code), révoquer les sessions, changer le rôle (`SUPER_ADMIN` seulement), supprimer (RGPD).
4. **Candidats** `/admin/candidats` : tableau (nom, titre, domaine, ville, complétude, statut de modération, visibilité, badges, date) ; fiche avec la vue complète du profil, CV (URL signée + audit), historique des candidatures, sollicitations reçues, signalements le concernant.
5. **Recruteurs / organisations** `/admin/organisations` : tableau (nom, secteur, pays, statut de vérification, plan, membres, offres, consommation des quotas) ; fiche : membres, abonnement et paiements, offres, sollicitations envoyées (volume, taux d'acceptation), signalements ; actions : vérifier/rejeter (motif, notification), offrir un abonnement ou prolonger manuellement (`ADMIN`, motif, audit), suspendre.
6. **Gestion des admins** `/admin/equipe` (`SUPER_ADMIN`) : inviter un modérateur/admin, changer son rôle, le désactiver.

## Critères d'acceptation

- Un `MODERATOR` n'accède ni aux revenus, ni aux paramètres, ni à la gestion des admins (tests).
- Toutes les tables supportent 100 000 lignes sans ralentissement visible (pagination serveur, index).
- Export CSV en UTF-8 avec BOM (ouverture correcte dans Excel), audité.

Commit : `feat(admin): dashboard, users, candidates and organizations`
