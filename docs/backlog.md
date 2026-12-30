# Backlog

Idées et travaux hors périmètre du prompt en cours. À prioriser ultérieurement.

---

## Hors W00–W04

- En-têtes CSP / HSTS complets pour la prod
- CI (typecheck, lint, test, e2e)
- Seed : enrichir expériences / formations des 30 candidats générés
- Endpoint HTTP dédié `POST /uploads/confirm` (confirmUpload est aujourd'hui un service appelé par les flux métier)
- Mapping e-mail riche par type dans `notify()` (aujourd'hui gabarit générique + exceptions signup)
- W06 : remplir `compatibleOffers` dans `GET /candidate/home`
- W05 : brancher `incrementSearchAppearances` / `incrementProfileViews` sur la recherche recruteur
- W08 : cron de purge définitive des comptes soft-deleted

## Hors W12 (recherche + liste offres recruteur livrées)

- `/espace-recruteur/talents/[id]` fiche complète LIMITED/FULL + contact + CV (placeholder en place)
- `/espace-recruteur/offres/nouvelle` + `/offres/[id]/modifier` formulaire maquette 11
- `/espace-recruteur/offres/[id]` kanban candidatures + sélection confidentielle
- Favoris : édition de note inline ; Contacter ouvre encore la fiche (dialogue contact sur fiche talent)
- Compte : édition org (PATCH), invitation/retrait équipe, page notifications
- `/espace-recruteur/abonnement` CheckoutPanel (CTA formule → `/tarifs` pour l’instant)
- Messages recruteur (pages encore stub)
- Filtres UI manquants vs API : compétences, sous-domaine, types d’opportunité, certification, niveau d’études
- Checkout `/espace-recruteur/abonnement` (CTA Premium pointe encore vers `/tarifs`)
- Publication unitaire 20 000 FCFA quand quota d’offres atteint (CTA quota → `/tarifs` pour l’instant)

## Compatibilité offre par IA

- Afficher le même avis sur le site web candidat
- Étendre l'analyse aux listes d'offres
- Score IA côté recruteur

## Import du CV par IA

- Même parcours sur le site web (`/espace-candidat`) : l'API est prête, seule l'app mobile l'utilise
- CV Word ou photo (PDF uniquement aujourd'hui)
- Politique de confidentialité : faire valider juridiquement le paragraphe sur l'analyse par Anthropic (transfert hors Cameroun / UE, durée de conservation)

## Landing / tarifs

- Appliquer réellement « 1er mois offert » au checkout `TALENT_PREMIUM_MONTHLY` (affichage landing déjà en place ; aujourd’hui le paiement reste à 5 000 XAF)

## Hors W10

- Clés i18n `Auth.*` (pages auth encore en français en dur, alignées maquettes)
- Reprise d'onboarding si session vérifiée mais `onboardingComplete=false` (formulaire dédié hors flux OTP)
- Identité réelle (photo / initiales) dans le shell des espaces (aujourd’hui placeholder AV)
- Cloche notifications du shell candidat : brancher `/espace-candidat/notifications` (lien encore `#`)
- Remplacer les liens offre de l’accueil / liste offres candidat `/offres/[id]` par `/espace-candidat/offres/[id]` (détail + dialogue candidature) quand la fiche espace existera
- Filtres offres ciblées (type, domaine, ville) sur `/espace-candidat/offres?tab=targeted`
- `/espace-candidat/profil/modifier` (maquette 14) : formulaire complet sections + upload S3 (stub en place)
- Politique webmail côté admin (file de vérification manuelle renforcée)

## Hors W13 (pages users/orgs/candidats/équipe livrées)

- 2FA TOTP obligatoire pour `ADMIN` / `SUPER_ADMIN` + session admin 8 h
- Instrumenter `UsageCounter` `TALENT_SEARCHES` dans `searchRecruiterTalents` pour remplacer le proxy apparitions
- Vues matérialisées KPI si les agrégats directs dépassent la cible perf
- W14 reste : vérifications/badges, recherches confidentielles, journal d'audit UI, raccourcis clavier file profils, fusion compétences
- W15 reste : `/admin/referentiels`, `/admin/abonnements`, `/admin/paiements`, `/admin/notifications`, `/admin/exports` (paramètres AppSetting livrés sur `/admin/parametres` ; manquent encore maintenance / minAppVersion / stores)
- Champ UI checkout web pour saisir un `promoCode` (API déjà prête)
