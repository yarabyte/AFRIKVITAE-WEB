# Tâches planifiées (cron VPS)

Toutes les routes : `POST {APP_URL}/api/cron/<job>`  
En-tête : `Authorization: Bearer $CRON_SECRET`  
Réponse JSON : `{ job, ok, durationMs, details? }`.

## Crontab (Africa/Douala = UTC+1)

```cron
# Abonnements — toutes les heures
0 * * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/subscriptions"

# Réconciliation paiements — toutes les 15 min
*/15 * * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/payments-reconcile"

# Offres (expiration + rappels) — quotidien 06:00 Douala (05:00 UTC)
0 5 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/offers"

# Sollicitations — quotidien 06:10 Douala
10 5 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/contact-requests"

# Digests quotidiens — 07:00 Douala (06:00 UTC)
0 6 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/digests"

# Digests hebdomadaires — lundi 07:15 Douala
15 6 * * 1 curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/digests?mode=weekly"

# Alertes recherches sauvegardées — quotidien 08:00 Douala
0 7 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/saved-search-alerts"

# Rappels profil incomplet — quotidien 09:00 Douala
0 8 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/profile-reminders"

# Privacy (purge) — quotidien 03:00 Douala
0 2 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/privacy"

# File jobs (no-op V1) — chaque minute
* * * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/job-queue"
```

## Jobs

| Job                   | Rôle                                                                  |
| --------------------- | --------------------------------------------------------------------- |
| `subscriptions`       | Rappels J-3, `EXPIRED` après `billing.graceDays`, retour plan gratuit |
| `payments-reconcile`  | `verifyPayment` si PENDING > 10 min ; `EXPIRED` si > 24 h             |
| `offers`              | Rappels expiration + passage `EXPIRED`                                |
| `contact-requests`    | Sollicitations `PENDING` → `EXPIRED`                                  |
| `digests`             | Messages non lus > 1 h (+ `?mode=weekly`)                             |
| `saved-search-alerts` | Alertes Pro                                                           |
| `profile-reminders`   | Profil incomplet J+3 / J+10                                           |
| `privacy`             | Anonymisation comptes DELETED J+30, CV inactifs                       |
| `job-queue`           | No-op (diffusion ciblée fire-and-forget en V1)                        |
