/**
 * Importe toutes les routes `/api/v1` pour peupler le registre OpenAPI.
 * Utilisé par `pnpm openapi:generate` et `GET /api/v1/openapi.json`.
 */

import "@/app/api/v1/me/route";
import "@/app/api/v1/onboarding/role/route";
import "@/app/api/v1/uploads/presign/route";
import "@/app/api/v1/referentials/route";
import "@/app/api/v1/skills/route";
import "@/app/api/v1/push-tokens/route";
import "@/app/api/v1/push-tokens/[token]/route";
import "@/app/api/v1/notification-preferences/route";
import "@/app/api/v1/notifications/route";
import "@/app/api/v1/notifications/read-all/route";
import "@/app/api/v1/notifications/[id]/read/route";
