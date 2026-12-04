# Décisions techniques

Journal des choix faits lorsque le CDC ou les règles métier laissent une latitude.
Format : date · sujet · décision · raison.

---

## 2026-12-04 — Format monétaire XAF

- **Décision** : séparateur de milliers = espace fine insécable U+202F (`Intl.NumberFormat('fr-FR')`), suffixe ` FCFA`.
- **Exemple** : `45 000 FCFA`.
- **Raison** : aligné sur la typographie française et le CDC / règles métier ; `tabular-nums` côté UI.

## 2026-12-04 — Prisma ORM 7

- **Décision** : Prisma 7 avec `prisma.config.ts`, generator `prisma-client`, output `src/generated/prisma`, adapter `@prisma/adapter-pg` + `pg`.
- **Raison** : configuration recommandée par la doc Prisma 7 (URL hors `schema.prisma`, driver adapter obligatoire).

## 2026-12-04 — Port PostgreSQL local

- **Décision** : exposer Postgres Docker sur le port hôte **15432** (`DATABASE_URL` …`@localhost:15432/…`).
- **Raison** : 5432/5433 sont souvent déjà pris par un PostgreSQL Homebrew / système.

## 2026-12-04 — Image stockage S3 en local

- **Décision** : `pgsty/silo` à la place de `minio/minio` ; création du bucket via `amazon/aws-cli` (plus `minio/mc`).
- **Raison** : images MinIO CE retirées de Docker Hub / Quay (sept. 2026). Silo reste compatible S3 / variables `MINIO_*`.
