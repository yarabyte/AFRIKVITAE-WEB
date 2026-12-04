# W15 — Admin : référentiels, plans et quotas, paiements, notifications, paramètres

**Phase C** · Prérequis : W14 · Joindre : `@docs/regles-metier.md`, `@docs/cahier-des-charges.md` (§8, §12, §34, §37)

---

Le CDC exige que « les quotas, prix, durées et limites » soient « paramétrés dans l'administration » et « évoluent sans modification majeure de l'application » (§8, §34). C'est l'objet de ce prompt.

## Tâches

1. **Référentiels** `/admin/referentiels` : onglets Domaines (code, libellés fr/en, ordre, actif), Sous-domaines, Compétences (fusion de doublons avec réaffectation des candidats et des offres), Pays (zone, devise, indicatif), Villes, Langues. Glisser-déposer pour l'ordre. Désactiver plutôt que supprimer quand l'élément est utilisé. Invalidation du cache `ETag` de `/referentials` à chaque modification.
2. **Plans et quotas** `/admin/plans` (`SUPER_ADMIN` pour modifier) : liste des plans par audience ; édition : libellés, description, prix (contrôle multiple de 5 en XAF), période, actif, ordre, plan gratuit par défaut, et **tableau des quotas** (une ligne par clé de `docs/regles-metier.md` §3, valeur ou « illimité » / « inclus »). Un changement de prix ne touche pas les abonnements en cours (le prix payé est figé sur le paiement) ; avertissement explicite. Historique des versions de chaque plan (table `PlanRevision`). Possibilité de créer un nouveau plan (ex. promotion) et un code promo simple (pourcentage ou montant, dates, nombre d'utilisations) appliqué au checkout.
3. **Abonnements et paiements** `/admin/abonnements`, `/admin/paiements` : tableaux filtrables (statut, plan, moyen, opérateur, période), détail du paiement avec payload CinetPay brut, bouton « Revérifier auprès de CinetPay », facture PDF, remboursement **manuel** (marquage + motif, le remboursement réel se fait côté CinetPay), export comptable CSV mensuel. Tableau de bord revenus par segment (recruteurs / candidats / publications / services RH).
4. **Notifications** `/admin/notifications` : envoi d'une annonce ciblée (tous, candidats, recruteurs, par domaine, par pays) en in-app + push + e-mail optionnel, aperçu, planification ; historique des envois ; édition des gabarits d'e-mail transactionnels (objet + blocs de texte, variables documentées), avec envoi de test.
5. **Paramètres** `/admin/parametres` (`SUPER_ADMIN`) : formulaire typé pour chaque `AppSetting` (Zod par clé) : pondérations du matching (avec aperçu du score sur un couple profil/offre de démo), modération, champs de la vue `LIMITED`, durée de grâce, conservation des données, mentions légales des factures, liens App Store / Play Store, `PAYMENTS_ENABLED_*` par plateforme, mode maintenance avec message, version minimale de l'app mobile (`minAppVersion` renvoyée par `/me` pour forcer la mise à jour).
6. **Exports statistiques** `/admin/exports` : profils par domaine/pays/disponibilité, offres et candidatures, revenus ; CSV ; audités ; données personnelles exclues sauf pour `SUPER_ADMIN`.

## Tests

- Modifier le quota `PROFILE_VIEWS_PER_MONTH` du plan Découverte de 5 à 10 → effet immédiat sur `/recruiter/entitlements` sans redéploiement.
- Modifier un prix → les abonnements actifs gardent leur montant, le prochain checkout utilise le nouveau prix.
- Modifier les pondérations de matching → scores recalculés dans la recherche.

Commit : `feat(admin): referentials, plans and quotas, billing, broadcasts and settings`
