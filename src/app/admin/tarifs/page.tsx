import { Tags } from "lucide-react";
import { redirect } from "next/navigation";

import { PlansListPanel } from "@/components/admin/plans-list-panel";
import { PromoCodesPanel } from "@/components/admin/promo-codes-panel";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAdminPlus } from "@/server/services/admin-guards";
import { listAdminPlans } from "@/server/services/admin-plans.service";

export default async function AdminTarifsPage() {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  if (!isAdminPlus(viewer.role)) {
    redirect("/admin");
  }

  const data = await listAdminPlans(viewer);

  return (
    <div className="space-y-6">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Tags className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Tarifs et quotas
            </h1>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              Plans, prix (multiples de 5 XAF) et quotas paramétrables sans redéploiement.
              {data.canEdit
                ? " Les modifications sont journalisées."
                : " Consultation seule — édition réservée au super-administrateur."}
            </p>
          </div>
        </div>
      </div>

      <PlansListPanel items={data.items} canEdit={data.canEdit} />

      <PromoCodesPanel
        canEdit={data.canEdit}
        plans={data.items
          .filter((p) => !p.isDefaultFree && p.priceAmount > 0)
          .map((p) => ({ id: p.id, code: p.code, nameFr: p.nameFr }))}
        promos={data.promos}
      />
    </div>
  );
}
