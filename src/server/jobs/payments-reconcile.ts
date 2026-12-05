import { prisma } from "@/server/db";
import {
  expireStalePendingPayment,
  fulfillVerifiedPayment,
} from "@/server/services/billing-fulfillment.service";

/**
 * Revérifie les PENDING > 10 min ; expire ceux > 24 h.
 */
export async function reconcilePayments(now = new Date()): Promise<{
  checked: number;
  expired: number;
}> {
  const tenMinAgo = new Date(now.getTime() - 10 * 60_000);
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60_000);

  const stale = await prisma.payment.findMany({
    where: {
      status: "PENDING",
      createdAt: { lt: tenMinAgo },
    },
    select: { transactionId: true, createdAt: true },
    take: 100,
  });

  let checked = 0;
  let expired = 0;

  for (const p of stale) {
    if (p.createdAt < dayAgo) {
      await expireStalePendingPayment(p.transactionId);
      expired += 1;
      continue;
    }
    await fulfillVerifiedPayment(p.transactionId);
    checked += 1;
  }

  return { checked, expired };
}
