import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { PlanEditForm } from "@/components/admin/plan-edit-form";
import { Button } from "@/components/ui/button";
import { formatXAF } from "@/lib/format";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAdminPlus } from "@/server/services/admin-guards";
import { getAdminPlan } from "@/server/services/admin-plans.service";
import { isAppError } from "@/server/http/errors";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminTarifDetailPage({ params }: PageProps) {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  if (!isAdminPlus(viewer.role)) {
    redirect("/admin");
  }

  const { id } = await params;
  let data;
  try {
    data = await getAdminPlan(viewer, id);
  } catch (error) {
    if (isAppError(error) && error.code === "NOT_FOUND") notFound();
    throw error;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
            <Link href="/admin/tarifs">Retour aux tarifs</Link>
          </Button>
          <h1 className="font-heading text-on-surface text-2xl font-semibold">
            {data.plan.nameFr}
          </h1>
          <p className="text-on-surface-variant mt-1 font-mono text-sm">{data.plan.code}</p>
        </div>
      </div>

      <PlanEditForm
        mode="edit"
        canEdit={data.canEdit}
        initial={{
          id: data.plan.id,
          code: data.plan.code,
          audience: data.plan.audience,
          nameFr: data.plan.nameFr,
          nameEn: data.plan.nameEn,
          descriptionFr: data.plan.descriptionFr,
          priceAmount: data.plan.priceAmount,
          interval: data.plan.interval,
          isActive: data.plan.isActive,
          sortOrder: data.plan.sortOrder,
          isDefaultFree: data.plan.isDefaultFree,
          quotas: data.plan.quotas,
        }}
      />

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold">Historique des versions</h2>
        {data.revisions.length === 0 ? (
          <p className="text-on-surface-variant text-sm">Aucune révision enregistrée.</p>
        ) : (
          <ul className="space-y-2">
            {data.revisions.map((rev) => {
              const snap = rev.snapshot as {
                priceAmount?: number;
                nameFr?: string;
              };
              return (
                <li
                  key={rev.id}
                  className="border-outline-variant rounded-md border px-3 py-2 text-sm"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">{rev.createdAtLabelFr}</span>
                    <span className="text-on-surface-variant">{rev.changedByName}</span>
                  </div>
                  {rev.note ? <p className="text-on-surface-variant mt-1">{rev.note}</p> : null}
                  <p className="text-on-surface-variant mt-1 font-mono text-xs">
                    {snap.nameFr ?? "—"} ·{" "}
                    {typeof snap.priceAmount === "number"
                      ? formatXAF(snap.priceAmount)
                      : "prix n/d"}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
