import type { PrismaClient } from "../../src/generated/prisma/client";
import { PLAN_CATALOG } from "../../src/lib/plan-catalog";

export { PLAN_CATALOG };

export async function seedPlans(prisma: PrismaClient) {
  for (const plan of PLAN_CATALOG) {
    const created = await prisma.plan.upsert({
      where: { code: plan.code },
      create: {
        code: plan.code,
        audience: plan.audience,
        nameFr: plan.nameFr,
        nameEn: plan.nameEn,
        descriptionFr: plan.descriptionFr,
        priceAmount: plan.priceAmount,
        currency: "XAF",
        interval: plan.interval,
        isActive: true,
        sortOrder: plan.sortOrder,
        isDefaultFree: plan.isDefaultFree,
      },
      update: {
        audience: plan.audience,
        nameFr: plan.nameFr,
        nameEn: plan.nameEn,
        descriptionFr: plan.descriptionFr,
        priceAmount: plan.priceAmount,
        interval: plan.interval,
        isActive: true,
        sortOrder: plan.sortOrder,
        isDefaultFree: plan.isDefaultFree,
      },
    });

    for (const quota of plan.quotas) {
      await prisma.planQuota.upsert({
        where: { planId_key: { planId: created.id, key: quota.key } },
        create: { planId: created.id, key: quota.key, value: quota.value },
        update: { value: quota.value },
      });
    }
  }
}
