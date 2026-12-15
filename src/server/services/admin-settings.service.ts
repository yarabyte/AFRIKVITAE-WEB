import type { Prisma } from "@/generated/prisma/client";
import {
  SETTINGS_CATALOG,
  parseSettingValue,
  type AdminSettingItem,
  type AdminSettingUpdateInput,
  type SettingCatalogEntry,
} from "@/schemas/admin-settings";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/http/errors";
import { assertAdminPlus, assertSuperAdmin } from "@/server/services/admin-guards";
import { audit } from "@/server/services/audit";
import { clearSettingsCache } from "@/server/services/settings";

export type { AdminSettingItem };

type AuditCtx = { request?: Request; requestId?: string };

export async function listAdminSettings(viewer: Viewer): Promise<{
  items: AdminSettingItem[];
  canEdit: boolean;
}> {
  assertAdminPlus(viewer);
  const canEdit = viewer.role === "SUPER_ADMIN";

  const rows = await prisma.appSetting.findMany({
    include: { updatedBy: { select: { name: true } } },
  });
  const byKey = new Map(rows.map((row) => [row.key, row]));

  const items: AdminSettingItem[] = SETTINGS_CATALOG.map((entry) => {
    const row = byKey.get(entry.key);
    return {
      key: entry.key,
      group: entry.group,
      labelFr: entry.labelFr,
      descriptionFr: entry.descriptionFr,
      kind: entry.kind,
      ...(entry.unit ? { unit: entry.unit } : {}),
      ...(entry.min !== undefined ? { min: entry.min } : {}),
      ...(entry.max !== undefined ? { max: entry.max } : {}),
      value: row?.value ?? defaultValueFor(entry),
      updatedAt: row?.updatedAt.toISOString() ?? null,
      updatedByName: row?.updatedBy?.name ?? null,
    };
  });

  return { items, canEdit };
}

function defaultValueFor(entry: SettingCatalogEntry): unknown {
  switch (entry.kind) {
    case "boolean":
      return false;
    case "number":
      return entry.min ?? 0;
    case "string-list":
      return [];
    case "matching-weights":
      return {
        domain: 25,
        skills: 30,
        experience: 15,
        location: 15,
        availability: 10,
        languages: 5,
        mandatoryCap: 40,
      };
    case "billing-legal":
      return {
        companyName: "Yarabyte SARL — AFRIKVITAE",
        address: "Douala",
        city: "Douala",
        country: "Cameroun",
        email: "facturation@afrikvitae.com",
      };
    case "visibility-limited":
      return {
        summary: true,
        allSkills: true,
        languages: true,
        mobility: true,
        experienceTitlesOnly: true,
        educationTitlesOnly: true,
        cv: false,
      };
    default:
      return null;
  }
}

export async function updateAdminSetting(
  viewer: Viewer,
  input: AdminSettingUpdateInput,
  ctx: AuditCtx = {},
): Promise<{ key: string }> {
  assertSuperAdmin(viewer);

  const entry = SETTINGS_CATALOG.find((item) => item.key === input.key);
  if (!entry) {
    throw new NotFoundError("Paramètre introuvable.");
  }

  let value: unknown;
  try {
    value = parseSettingValue(entry.kind, input.value);
  } catch {
    throw new ValidationError("Valeur de paramètre invalide.");
  }

  if (entry.kind === "number") {
    const num = value as number;
    if (entry.min !== undefined && num < entry.min) {
      throw new ValidationError(`La valeur minimale est ${entry.min}.`);
    }
    if (entry.max !== undefined && num > entry.max) {
      throw new ValidationError(`La valeur maximale est ${entry.max}.`);
    }
  }

  const previous = await prisma.appSetting.findUnique({ where: { key: entry.key } });

  await prisma.appSetting.upsert({
    where: { key: entry.key },
    create: {
      key: entry.key,
      value: value as Prisma.InputJsonValue,
      updatedById: viewer.user.id,
    },
    update: {
      value: value as Prisma.InputJsonValue,
      updatedById: viewer.user.id,
    },
  });

  clearSettingsCache();

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "SETTING_UPDATED",
    { type: "AppSetting", id: entry.key },
    {
      key: entry.key,
      previous: previous?.value ?? null,
      next: value,
    },
  );

  return { key: entry.key };
}
