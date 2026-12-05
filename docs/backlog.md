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
