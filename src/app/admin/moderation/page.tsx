import {
  Briefcase,
  ChevronRight,
  ClipboardCheck,
  Flag,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { getModerationOverview } from "@/server/services/admin-moderation.service";

const QUEUES: Array<{
  href: string;
  title: string;
  description: string;
  key: "pendingProfiles" | "pendingOffers" | "openReports";
  icon: LucideIcon;
  accent: "primary" | "secondary" | "alert";
}> = [
  {
    href: "/admin/moderation/profils",
    title: "Profils candidats",
    description: "Profils en attente d'approbation ou de rejet.",
    key: "pendingProfiles",
    icon: UserRound,
    accent: "primary",
  },
  {
    href: "/admin/moderation/offres",
    title: "Offres",
    description: "Offres en validation avant publication.",
    key: "pendingOffers",
    icon: Briefcase,
    accent: "secondary",
  },
  {
    href: "/admin/moderation/signalements",
    title: "Signalements",
    description: "Signalements ouverts à traiter.",
    key: "openReports",
    icon: Flag,
    accent: "alert",
  },
];

const ACCENT = {
  primary: {
    wrap: "bg-primary/10 text-primary",
    ring: "hover:border-primary/30",
  },
  secondary: {
    wrap: "bg-secondary-container/40 text-secondary",
    ring: "hover:border-secondary/30",
  },
  alert: {
    wrap: "bg-error/10 text-error",
    ring: "hover:border-error/30",
  },
} as const;

export default async function AdminModerationPage() {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  const overview = await getModerationOverview(viewer);
  const totalPending = overview.pendingProfiles + overview.pendingOffers + overview.openReports;

  return (
    <div className="space-y-5">
      <div className="border-outline-variant/70 from-primary/[0.06] via-surface-container-lowest to-surface-container-low rounded-xl border bg-gradient-to-br px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="bg-primary/10 text-primary mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg">
              <ClipboardCheck className="size-4" aria-hidden />
            </span>
            <div>
              <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
                Modération
              </h1>
              <p className="text-on-surface-variant mt-0.5 text-sm">
                Files d&apos;attente pour les profils, offres et signalements.
              </p>
            </div>
          </div>
          <p
            className={cn(
              "inline-flex items-center gap-2 self-start rounded-lg px-3 py-2 text-sm sm:self-auto",
              totalPending > 0
                ? "bg-error/10 text-error"
                : "bg-surface-container-low text-on-surface-variant",
            )}
          >
            <span className="font-mono text-lg font-semibold tabular-nums">
              {totalPending.toLocaleString("fr-FR")}
            </span>
            <span>élément{totalPending === 1 ? "" : "s"} à traiter</span>
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {QUEUES.map((queue) => {
          const count = overview[queue.key];
          const Icon = queue.icon;
          const accent = ACCENT[queue.accent];
          return (
            <Link
              key={queue.href}
              href={queue.href}
              className={cn(
                "group border-outline-variant/70 bg-surface-container-lowest hover:bg-surface-container-low flex flex-col gap-4 rounded-xl border p-5 transition-colors duration-150",
                accent.ring,
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cn(
                    "inline-flex size-10 items-center justify-center rounded-lg",
                    accent.wrap,
                  )}
                  aria-hidden
                >
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <Badge
                  variant={
                    count > 0 ? (queue.accent === "alert" ? "rejected" : "pending") : "outline"
                  }
                  className="font-mono tabular-nums"
                >
                  {count.toLocaleString("fr-FR")}
                </Badge>
              </div>
              <div className="flex flex-1 flex-col gap-1">
                <h2 className="font-heading text-on-surface text-lg font-semibold tracking-tight">
                  {queue.title}
                </h2>
                <p className="text-on-surface-variant text-sm leading-relaxed">
                  {queue.description}
                </p>
              </div>
              <span className="text-primary inline-flex items-center gap-1 text-sm font-medium">
                Ouvrir la file
                <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
