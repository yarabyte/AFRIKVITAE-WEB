import { CalendarRange } from "lucide-react";
import { Suspense } from "react";

import { DashboardCharts } from "@/components/admin/dashboard-charts";
import { DashboardKpiGrid } from "@/components/admin/dashboard-kpi-grid";
import { DashboardPeriodSelect } from "@/components/admin/dashboard-period-select";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveDashboardPeriod } from "@/lib/period";
import { adminStatsQuerySchema } from "@/schemas/admin-stats";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { getAdminDashboardStats } from "@/server/services/admin-dashboard.service";

type AdminPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function formatPeriodDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

async function DashboardBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

  const raw = {
    preset: firstParam(params.preset),
    from: firstParam(params.from),
    to: firstParam(params.to),
  };

  const parsed = adminStatsQuerySchema.safeParse({
    preset: raw.preset ?? "30d",
    ...(raw.from ? { from: raw.from } : {}),
    ...(raw.to ? { to: raw.to } : {}),
  });

  const query = parsed.success ? parsed.data : adminStatsQuerySchema.parse({ preset: "30d" });

  let periodError: string | null = null;
  try {
    resolveDashboardPeriod({
      preset: query.preset,
      from: query.from,
      to: query.to,
    });
  } catch (error) {
    periodError = error instanceof Error ? error.message : "Période invalide.";
  }

  const effectiveQuery = periodError ? adminStatsQuerySchema.parse({ preset: "30d" }) : query;

  const stats = await getAdminDashboardStats(viewer, effectiveQuery);

  return (
    <div className="space-y-8">
      <div className="border-outline-variant/70 bg-surface-container-lowest overflow-hidden rounded-xl border">
        <div className="border-outline-variant/50 from-primary/[0.06] via-surface-container-lowest to-secondary-container/20 flex flex-col gap-5 border-b bg-gradient-to-br px-4 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div className="space-y-2">
            <h1 className="font-heading text-on-surface text-2xl font-semibold tracking-tight">
              Tableau de bord
            </h1>
            <p className="text-on-surface-variant inline-flex items-center gap-2 text-sm">
              <CalendarRange className="text-primary size-4 shrink-0" aria-hidden />
              <span>
                Du {formatPeriodDate(stats.period.from)} au {formatPeriodDate(stats.period.to)}
                <span className="text-outline"> · Africa/Douala</span>
              </span>
            </p>
          </div>
          <DashboardPeriodSelect
            preset={stats.period.preset}
            fromDate={stats.period.from}
            toDate={stats.period.to}
          />
        </div>

        {(periodError || !stats.canViewRevenue) && (
          <div className="space-y-2 px-4 py-3 sm:px-6">
            {periodError ? (
              <p className="border-error/30 bg-error/5 text-error rounded-md border px-3 py-2 text-sm">
                {periodError} Affichage de la période 30 jours.
              </p>
            ) : null}
            {!stats.canViewRevenue ? (
              <p className="text-on-surface-variant text-sm">
                Les indicateurs de revenus sont réservés aux administrateurs.
              </p>
            ) : null}
          </div>
        )}
      </div>

      <DashboardKpiGrid stats={stats} />
      <DashboardCharts stats={stats} />
    </div>
  );
}

function DashboardFallback() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-40" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

export default function AdminDashboardPage({ searchParams }: AdminPageProps) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardBody searchParams={searchParams} />
    </Suspense>
  );
}
