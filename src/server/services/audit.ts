import type { Prisma } from "@/generated/prisma/client";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";

type AuditEntity = {
  type: string;
  id?: string;
};

type AuditContext = {
  viewer?: Viewer | null;
  request?: Request;
  requestId?: string;
};

export async function audit(
  ctx: AuditContext,
  action: string,
  entity: AuditEntity,
  metadata?: Record<string, unknown>,
): Promise<void> {
  const ip =
    ctx.request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    ctx.request?.headers.get("x-real-ip") ??
    null;
  const userAgent = ctx.request?.headers.get("user-agent") ?? null;

  const meta: Prisma.InputJsonValue = {
    ...(metadata ?? {}),
    ...(ctx.requestId ? { requestId: ctx.requestId } : {}),
  };

  await prisma.auditLog.create({
    data: {
      actorId: ctx.viewer?.user.id ?? null,
      actorRole: ctx.viewer?.role ?? null,
      action,
      entityType: entity.type,
      entityId: entity.id ?? null,
      metadata: meta,
      ip,
      userAgent,
    },
  });
}
