# W16 — Durcissement, recette et déploiement sur VPS

**Phase C (fin)** · Prérequis : W15 · Joindre : `@.cursor/rules/30-securite-donnees.mdc`, `@docs/cahier-des-charges.md` (§13, §20, §21, §22)

---

Prépare la mise en production sur le VPS et la recette selon les critères du CDC §22.

## Tâches

1. **Revue de sécurité** : parcours chaque route `/api/v1` et chaque Server Action ; produis `docs/security-review.md` (tableau route → auth → rôle → contrôle de propriété → rate limit → test associé) et corrige les manques. En-têtes de sécurité (CSP stricte avec nonce, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy). Vérifie : injection SQL sur la recherche, XSS sur résumé/messages/offres, IDOR sur toutes les routes à identifiant, CSRF sur les mutations par cookie, énumération d'e-mails à l'inscription et au mot de passe oublié (réponses identiques), brute force. `pnpm audit` sans vulnérabilité haute.
2. **Recette automatisée** : un test e2e Playwright par critère du CDC §22 (compte candidat, profil, CV, recherche, freemium, premium, paiement succès/échec/expiration, sécurité des données privées, notifications, administration), regroupés dans `tests/e2e/recette/` avec un rapport HTML.
3. **Performance** : `pnpm bench:search` < 300 ms p95 sur 50 000 profils ; vérifie les index avec `EXPLAIN ANALYZE` et documente ; images via `next/image`, pages publiques en ISR.
4. **Docker production** : `Dockerfile` multi-étapes (`output: "standalone"`, utilisateur non root, healthcheck sur `/api/health`), `docker-compose.prod.yml` : app, PostgreSQL (volume, paramètres de mémoire), MinIO (volume), Redis optionnel, conteneur cron (supercronic) qui appelle les routes `/api/cron/*`, reverse proxy **Caddy** (TLS automatique Let's Encrypt, domaines `afrikvitae.com`, `www`, `api` si séparé, `files` pour MinIO si nécessaire). Les migrations Prisma s'exécutent au démarrage via un service `migrate` dédié, pas dans l'app. Compatible Coolify (documente la variante).
5. **Sauvegardes** : `pg_dump` quotidien chiffré + rotation (7 quotidiennes, 4 hebdomadaires, 6 mensuelles) vers un stockage externe ; réplication du bucket MinIO ; procédure de restauration **testée** et décrite dans `docs/exploitation.md`.
6. **Supervision** : logs JSON vers fichier/rotation ou Loki, Uptime Kuma (ou équivalent) sur `/api/health`, alertes e-mail ; Sentry si DSN fourni ; tableau des crons exécutés (dernier passage, durée, erreur) dans l'admin `/admin/systeme`.
7. **Environnements** : `development`, `staging` (sous-domaine, CinetPay en mode test, bannière « Environnement de test »), `production`. Pipeline GitHub Actions : lint + typecheck + tests unitaires + intégration (service Postgres) + build de l'image + déploiement staging sur push `main`, production sur tag.
8. **Documentation** (livrables CDC §21) : `docs/technique.md` (architecture, modèle de données avec diagramme Mermaid, conventions), `docs/exploitation.md` (déploiement, variables, crons, sauvegardes, restauration, rotation des secrets, procédure d'incident), `docs/admin-guide.md` (guide utilisateur du back-office pour la formation des administrateurs AFRIKVITAE).

## Critères d'acceptation

- Déploiement sur un VPS vierge en suivant uniquement `docs/exploitation.md`.
- Les 10 critères de recette du CDC §22 sont verts dans le rapport Playwright.

Commit : `chore(release): security hardening, acceptance tests and vps deployment`
