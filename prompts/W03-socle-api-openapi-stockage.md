# W03 — Socle de l'API v1 : handler, erreurs, OpenAPI, stockage, référentiels

**Phase A** · Prérequis : W02 · Joindre : `@.cursor/rules/20-api-v1.mdc`, `@docs/api-v1-endpoints.md`

---

Construis le socle technique commun à toutes les routes `/api/v1`, puis les premières routes transverses. À la fin de ce prompt, l'app mobile doit pouvoir générer son client depuis `openapi.json`.

## Tâches

1. **Erreurs typées** `src/server/http/errors.ts` : `AppError` + sous-classes pour chaque code de `@.cursor/rules/20-api-v1.mdc`, avec message français par défaut. Conversion des `ZodError` en `VALIDATION_ERROR` + `fieldErrors`, des erreurs Prisma `P2002` en `CONFLICT`, `P2025` en `NOT_FOUND`. Les erreurs inattendues → 500 générique (« Une erreur est survenue, réessayez dans un instant. ») et log complet.
2. **Wrapper** `src/server/http/handler.ts` : `defineRoute({ method, path, auth, roles, query?, params?, body?, response, rateLimit?, openapi: { operationId, tag, summary } }, async (ctx) => …)`. Il gère requestId, viewer, validation, sérialisation, logs (durée, statut), en-têtes `X-Request-Id`. Il **enregistre aussi la route dans le registre OpenAPI**, de sorte qu'une route ne peut pas exister sans sa documentation.
3. **Pagination** `src/server/http/pagination.ts` (curseur) + schéma Zod générique `paginated(itemSchema)`.
4. **Rate limit** `src/server/http/rate-limit.ts` : `rate-limiter-flexible` en mémoire par défaut, Redis si `REDIS_URL` est défini (ajoute le service optionnel au compose). Profils : `default` 120/min, `search` 30/min, `contact` 20/h, `checkout` 10/h.
5. **OpenAPI** `src/server/openapi/` : registre, schéma de sécurité `bearerAuth` + `cookieAuth`, schémas d'erreur communs, génération du document. `GET /api/v1/openapi.json` (public) ; `/api/docs` (Scalar) en dev uniquement ; script `pnpm openapi:generate` qui écrit `public/openapi.json` (versionné, l'app mobile peut le récupérer depuis le dépôt ou l'URL).
6. **Stockage** `src/server/storage/` : client S3 (MinIO, `forcePathStyle`), `createUploadUrl({ kind, userId, mimeType, sizeBytes })` avec règles de `@.cursor/rules/30-securite-donnees.mdc`, `confirmUpload(key)` (HeadObject + contrôle taille/MIME + signature PDF pour les CV), `createDownloadUrl(key, ttl=300)`, `deleteObject`. Route `POST /api/v1/uploads/presign`.
7. **Référentiels** `GET /api/v1/referentials` : domaines + sous-domaines, pays + villes, langues, et **tous les enums avec libellés fr/en** (disponibilité, mobilité, type d'opportunité, niveaux de langue, statuts de candidature côté candidat selon `docs/regles-metier.md` §8, motifs de signalement). `ETag` + cache. `GET /api/v1/skills?query=&domainId=` (trigram, 20 résultats, approuvées d'abord).
8. **Audit** `src/server/services/audit.ts` : `audit(ctx, action, entity, metadata)`.
9. **Notifications — socle** `src/server/notifications/dispatch.ts` : `notify(userId, type, payload)` qui crée la `Notification` en base et, selon `NotificationPreference` et la matrice de `docs/regles-metier.md` §10, envoie le push (expo-server-sdk, gestion des tickets et des tokens invalides → suppression) et/ou l'e-mail. Routes : `POST/DELETE /push-tokens`, `GET/PATCH /notification-preferences`, `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all`.
10. Migre `/me` et `/onboarding/role` (W02) sur `defineRoute`.

## Tests

- Test unitaire du wrapper : validation 422 avec `fieldErrors`, 401, 403 par rôle, 500 masqué.
- Test qui charge `openapi.json` et vérifie que chaque route du dossier `src/app/api/v1` y figure avec un `operationId` unique.
- Test d'upload : presign → PUT vers MinIO → confirm ; un faux PDF (texte renommé) est refusé.

## Critères d'acceptation

- `curl /api/v1/openapi.json` renvoie un document OpenAPI 3.1 valide (validé par `@readme/openapi-parser` ou équivalent dans un test).
- `docs/api-v1-endpoints.md` à jour.

Commit : `feat(api): add v1 route foundation, openapi, storage, referentials and notifications`
