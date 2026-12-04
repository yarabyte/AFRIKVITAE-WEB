# W08 — Paiement CinetPay, abonnements, factures et tâches planifiées

**Phase A** · Prérequis : W07 · Joindre : `@design/stitch/06-abonnement-mobile-money.html`, `@design/stitch/17-recruteur-compte-factures.html`, `@docs/cahier-des-charges.md` (§8, §9, §34), `@docs/regles-metier.md` (§2, §3, §8)

---

Implémente le paiement des abonnements (recruteur PME/Pro, Talent Premium) et de la publication unitaire avec **CinetPay** (Mobile Money MTN / Orange et carte), puis tous les crons. Avant de coder, lis la documentation officielle à jour de CinetPay (initialisation de paiement, notification/IPN avec vérification du jeton HMAC, vérification de transaction) et cite dans `docs/payments.md` les URLs et champs exacts utilisés.

## Tâches

1. **Abstraction** `src/server/payments/provider.ts` : interface `PaymentProvider { initPayment(input): Promise<{ paymentUrl, providerRef }>; verifyPayment(transactionId): Promise<VerifiedStatus>; verifyNotification(request): Promise<{ transactionId } | null> }`. Implémentations `CinetPayProvider` et `MockPaymentProvider` (sélection par `CINETPAY_MODE`). Le mock expose une page `/dev/mock-checkout/:transactionId` avec boutons « Simuler succès / échec » (dev uniquement).
2. **Checkout** `POST /api/v1/billing/checkout` `{ planCode, channel: "MOBILE_MONEY" | "CARD", phone?, offerId? }` :
   - vérifie l'audience du plan vs le rôle, le plan actif, le téléphone camerounais (`+237` + 9 chiffres commençant par 6) ;
   - crée `Payment PENDING` (+ `Subscription PENDING_PAYMENT` ou lien vers l'offre pour `JOB_POST_SINGLE`) ;
   - `transactionId` unique (`AV-<timestamp>-<random>`), montant en XAF multiple de 5, `currency: "XAF"`, canaux CinetPay correspondant au choix, numéro du client pré-rempli, `notify_url = APP_URL/api/webhooks/cinetpay`, `return_url` = page web `/paiement/retour?tx=…` qui sait rediriger vers `afrikvitae://billing/return?tx=…` quand l'appel vient du mobile (`X-Client: mobile` mémorisé sur le `Payment`) ;
   - renvoie `{ paymentId, transactionId, paymentUrl }` ;
   - bloque le checkout si `PAYMENTS_ENABLED_IOS/ANDROID` est faux pour la plateforme appelante (`X-Platform`) → `FORBIDDEN` avec message « La souscription se fait sur afrikvitae.com » (voir README, risque de refus App Store/Play Store).
3. **Webhook** `POST /api/webhooks/cinetpay` : vérifie le jeton HMAC, **puis** appelle `verifyPayment` (ne jamais utiliser le statut du corps reçu), met à jour le paiement de façon **idempotente** (verrou sur `transactionId`, rien ne se passe si déjà final), journalise le payload brut. Succès → active ou prolonge l'abonnement (`currentPeriodEnd` = max(now, ancienne fin) + intervalle), ou publie l'offre payée ; génère la facture ; notifie (« Abonnement activé », « Paiement reçu »). Échec → `FAILED` + notification « Échec de paiement » avec motif lisible. Répond toujours 200 rapidement.
4. **Statut** `GET /api/v1/billing/payments/:id` (polling par les apps au retour du checkout ; si `PENDING` depuis plus de 2 min, l'endpoint relance `verifyPayment` lui-même).
5. **Abonnement** `GET /billing/subscription` (formule, montant, « Renouvellement le 18 déc. », statut), `POST /billing/subscription/cancel` (`cancelAtPeriodEnd`), changement de formule (nouveau checkout, prorata non géré en V1 : documente-le). Pas de prélèvement automatique en Mobile Money : le « renouvellement » = rappel + nouveau paiement. Statuts et grâce selon §8.
6. **Factures** : numérotation séquentielle `AV-2026-000114` (séquence Postgres, sans trou), PDF généré côté serveur (`@react-pdf/renderer`) avec logo, mentions légales de Yarabyte/AFRIKVITAE paramétrables dans `AppSetting billing.legal`, client, formule, période, moyen (« MTN Mobile Money »), montant TTC/HT si TVA paramétrée ; stocké sur S3. `GET /billing/payments` (historique maquette 17 : libellé, mois, moyen, n° de facture, montant, badge « Payé ») et `GET /billing/invoices/:id/pdf` (URL signée).
7. **Plans** `GET /api/v1/plans?audience=` (maquette 06 : nom, prix, période, description, avantages lisibles générés depuis les quotas, mention « ne garantit ni entretien ni recrutement »).
8. **Crons** `src/app/api/cron/[job]/route.ts` protégés par `CRON_SECRET` (en-tête `Authorization: Bearer`), et `docs/crons.md` avec la crontab du VPS :
   - `subscriptions` (toutes les heures) : rappels J-3, passage `EXPIRED` après la grâce, retour au plan gratuit, notifications ;
   - `payments-reconcile` (15 min) : revérifie les paiements `PENDING` de plus de 10 min, expire ceux de plus de 24 h ;
   - `offers` (quotidien) : rappels d'expiration et passage `EXPIRED` (W06) ;
   - `contact-requests` (quotidien) : expiration à 30 jours ;
   - `digests` (quotidien 7 h Africa/Douala + hebdomadaire lundi) : récap offres compatibles, candidatures, messages non lus ;
   - `saved-search-alerts` (quotidien) : exécute les recherches sauvegardées des plans Pro et notifie les nouveaux profils ;
   - `profile-reminders` (quotidien) : profil incomplet J+3, J+10 ;
   - `privacy` (quotidien) : purge définitive des comptes supprimés depuis 30 jours (S3 + anonymisation), CV inactifs ;
   - `job-queue` (chaque minute) : traite la file de diffusion ciblée de W06.
     Chaque job est idempotent, journalise son exécution et sa durée.

## Tests

- Flux complet en mode mock : checkout → webhook succès → abonnement actif → entitlements PME → facture générée.
- Webhook rejoué 3 fois → une seule activation et une seule facture.
- Webhook avec jeton invalide → 200 sans effet + log d'alerte ; webhook valide mais vérification CinetPay « refusé » → `FAILED`.
- Expiration : abonnement échu depuis 4 jours → `EXPIRED`, retour aux quotas Découverte.
- Numérotation des factures continue sous concurrence (10 paiements simultanés).

## Critères d'acceptation

- `docs/payments.md` : schéma du flux (web et mobile), variables, procédure de test en mode `live` avec un petit montant, exposition du webhook en dev via tunnel (cloudflared/ngrok).

Commit : `feat(billing): cinetpay payments, subscriptions, invoices and scheduled jobs`
