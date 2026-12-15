import { UsersRound } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { TeamPanel } from "@/components/admin/team-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { listAdminTeam } from "@/server/services/admin-team.service";

export const instant = false;

async function EquipeBody() {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  if (viewer.role !== "SUPER_ADMIN") {
    redirect("/admin");
  }

  const team = await listAdminTeam(viewer);

  return (
    <div className="space-y-6">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
            <UsersRound className="size-4" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Équipe admin
            </h1>
            <p className="text-on-surface-variant mt-0.5 text-sm">
              Inviter des modérateurs ou administrateurs, changer un rôle, désactiver un accès.
            </p>
          </div>
        </div>
      </div>
      <TeamPanel items={team.items} currentUserId={viewer.user.id} />
    </div>
  );
}

export default function AdminTeamPage() {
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
      <EquipeBody />
    </Suspense>
  );
}
