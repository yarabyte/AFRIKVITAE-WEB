import Link from "next/link";

import { PlanEditForm } from "@/components/admin/plan-edit-form";
import { Button } from "@/components/ui/button";
import { RECRUITER_PLAN_KEYS } from "@/schemas/admin-plans";
import { requireSpaceViewer } from "@/server/auth/require-space";

export default async function AdminTarifNouveauPage() {
  await requireSpaceViewer(["SUPER_ADMIN"]);

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
          <Link href="/admin/tarifs">Retour aux tarifs</Link>
        </Button>
        <h1 className="font-heading text-on-surface text-2xl font-semibold">Nouveau plan</h1>
        <p className="text-on-surface-variant mt-1 text-sm">
          Créer une formule (ex. promotion) avec ses quotas.
        </p>
      </div>

      <PlanEditForm
        mode="create"
        canEdit
        initial={{
          code: "NOUVEAU_PLAN",
          audience: "RECRUITER",
          nameFr: "",
          nameEn: "",
          descriptionFr: "",
          priceAmount: 0,
          interval: "MONTH",
          isActive: true,
          sortOrder: 10,
          isDefaultFree: false,
          quotas: RECRUITER_PLAN_KEYS.map((key) => ({ key, value: 0 })),
        }}
      />
    </div>
  );
}
