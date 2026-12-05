import { prisma } from "@/server/db";

/** Expire les sollicitations PENDING dont expiresAt est passé. */
export async function expireContactRequests(now = new Date()): Promise<{ expired: number }> {
  const result = await prisma.contactRequest.updateMany({
    where: {
      status: "PENDING",
      expiresAt: { lt: now },
    },
    data: { status: "EXPIRED" },
  });
  return { expired: result.count };
}
