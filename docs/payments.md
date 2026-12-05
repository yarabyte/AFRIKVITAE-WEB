# Paiements AFRIKVITAE (CinetPay)

## Flux

```mermaid
sequenceDiagram
  participant App as Web / Mobile
  participant API as API v1
  participant CP as CinetPay / Mock
  participant WH as Webhook

  App->>API: POST /billing/checkout
  API->>API: Payment PENDING + Subscription PENDING_PAYMENT
  API->>CP: POST /v2/payment (init)
  CP-->>API: payment_url
  API-->>App: { paymentId, transactionId, paymentUrl }
  App->>CP: Ouvre paymentUrl
  CP->>WH: POST /api/webhooks/cinetpay (x-token HMAC)
  WH->>CP: POST /v2/payment/check (statut autoritatif)
  WH->>WH: Active abonnement / offre + facture (idempotent)
  App->>API: GET /billing/payments/:id (polling)
```

- **Web** : `return_url` → `/paiement/retour?tx=…` (affiche le statut).
- **Mobile** (`X-Client: mobile` stocké sur le paiement) : la page retour redirige vers `afrikvitae://billing/return?tx=…`.

Changement de formule = **nouveau checkout** ; **pas de prorata en V1** (voir `docs/decisions.md`). Pas de prélèvement automatique Mobile Money : le renouvellement = rappel J-3 + nouveau paiement.

## URLs et champs CinetPay (doc officielle)

Sources : [Initialisation](https://docs.cinetpay.com/api/1.0-fr/checkout/initialisation), [Notification](https://docs.cinetpay.com/api/1.0-fr/checkout/notification), [HMAC](https://docs.cinetpay.com/api/1.0-fr/checkout/hmac), [Vérification](https://docs.cinetpay.com/api/1.0-fr/checkout/verification).

| Étape | Méthode / URL                                                    |
| ----- | ---------------------------------------------------------------- |
| Init  | `POST https://api-checkout.cinetpay.com/v2/payment` (JSON)       |
| Vérif | `POST https://api-checkout.cinetpay.com/v2/payment/check` (JSON) |
| IPN   | `POST {APP_URL}/api/webhooks/cinetpay`                           |

**Init — champs utilisés** : `apikey`, `site_id`, `transaction_id`, `amount` (multiple de 5), `currency` (`XAF`), `description`, `notify_url`, `return_url`, `channels` (`MOBILE_MONEY` \| `CREDIT_CARD`), `lang` (`fr`), `metadata` (paymentId), `customer_phone_number` + `lock_phone_number` (Mobile Money), `customer_name`, `customer_email`, `customer_id`.

**Réponse init attendue** : `code === "201"` et `data.payment_url`.

**IPN** : en-tête `x-token` = HMAC-SHA256 de la concaténation (ordre exact)  
`cpm_site_id + cpm_trans_id + cpm_trans_date + cpm_amount + cpm_currency + signature + payment_method + cel_phone_num + cpm_phone_prefixe + cpm_language + cpm_version + cpm_payment_config + cpm_page_action + cpm_custom + cpm_designation + cpm_error_message`  
avec `CINETPAY_SECRET_KEY`. Ne jamais activer sur le corps reçu : toujours `payment/check`.

**Vérif — succès** : `code === "00"` et `data.status === "ACCEPTED"`.

## Variables d'environnement

| Variable                                            | Rôle                                                  |
| --------------------------------------------------- | ----------------------------------------------------- |
| `CINETPAY_API_KEY`                                  | Clé API marchand                                      |
| `CINETPAY_SITE_ID`                                  | Site ID                                               |
| `CINETPAY_SECRET_KEY`                               | Secret HMAC IPN                                       |
| `CINETPAY_MODE`                                     | `mock` \| `live`                                      |
| `APP_URL`                                           | Base `notify_url` / `return_url`                      |
| `PAYMENTS_ENABLED_IOS` / `PAYMENTS_ENABLED_ANDROID` | Bloquent le checkout in-app si `false` (`X-Platform`) |
| `CRON_SECRET`                                       | Bearer des jobs `/api/cron/*`                         |

## Mode mock (dev / tests)

1. `CINETPAY_MODE=mock`
2. Checkout renvoie `paymentUrl` = `{APP_URL}/dev/mock-checkout/{transactionId}`
3. Boutons « Simuler succès / échec » → IPN mock signée + `verifyPayment` local
4. Ou tests d’intégration : appel direct du webhook avec HMAC mock

## Test live (petit montant)

1. Compte CinetPay sandbox / production + clés dans `.env`, `CINETPAY_MODE=live`
2. Exposer le webhook : `cloudflared tunnel --url http://localhost:3000` (ou ngrok) → mettre `APP_URL` sur l’URL publique
3. Checkout `TALENT_PREMIUM_MONTHLY` (2 500 XAF) ou montant de test CinetPay
4. Payer en Mobile Money de test ; vérifier IPN, `Payment SUCCEEDED`, facture `AV-YYYY-…`, entitlements
5. Rejouer l’IPN : une seule activation / facture

## Mentions légales facture

Paramètre `AppSetting` clé `billing.legal` (raison sociale, adresse, NIU, TVA éventuelle). TVA : `billing.vatRate` (0 = TTC = HT).
