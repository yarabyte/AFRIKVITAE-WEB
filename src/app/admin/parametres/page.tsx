import { Settings } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SettingsPanel } from "@/components/admin/settings-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAdminPlus } from "@/server/services/admin-guards";
import { listAdminSettings } from "@/server/services/admin-settings.service";

export const instant = false;

async function ParametresBody() {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  if (!isAdminPlus(viewer.role)) {
    redirect("/admin");
  }

  const data = await listAdminSettings(viewer);

  return (
    <div className="space-y-6">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Settings className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Paramètres
            </h1>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              Réglages métier lus depuis AppSetting — sans redéploiement.
              {data.canEdit
                ? " Les modifications sont journalisées."
                : " Consultation seule — édition réservée au super-administrateur."}
            </p>
          </div>
        </div>
      </div>

      <SettingsPanel items={data.items} canEdit={data.canEdit} />
    </div>
  );
}

export default function AdminParametresPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      }
    >
      <ParametresBody />
    </Suspense>
  );
}
