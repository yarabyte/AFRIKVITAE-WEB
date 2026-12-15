"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatXAF } from "@/lib/format";
import type { AdminStatsResponse } from "@/schemas/admin-stats";

const DOMAIN_COLORS = [
  "var(--primary)",
  "var(--secondary)",
  "var(--tertiary)",
  "var(--primary-container)",
  "var(--secondary-container)",
  "var(--tertiary-container)",
  "var(--outline)",
  "var(--on-surface-variant)",
];

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid var(--outline-variant)",
  background: "var(--surface-container-lowest)",
  boxShadow: "none",
  fontSize: 12,
};

function ChartCard({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={`border-outline-variant/70 gap-0 py-0 shadow-none ${className ?? ""}`}>
      <CardHeader className="border-outline-variant/50 border-b px-4 py-4">
        <CardTitle className="font-heading text-base font-semibold tracking-tight">
          {title}
        </CardTitle>
        {description ? (
          <CardDescription className="text-on-surface-variant text-xs">
            {description}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="px-2 py-4 sm:px-4">{children}</CardContent>
    </Card>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="bg-surface-container-low flex h-56 items-center justify-center rounded-lg px-4">
      <p className="text-on-surface-variant text-center text-sm">{message}</p>
    </div>
  );
}

function formatShortDate(iso: string): string {
  const [, month, day] = iso.split("-");
  return `${day}/${month}`;
}

export function DashboardCharts({ stats }: { stats: AdminStatsResponse }) {
  const signupData = stats.charts.signupsByDay.map((d) => ({
    ...d,
    label: formatShortDate(d.date),
  }));

  const revenueData =
    stats.charts.revenueByMonth?.map((m) => ({
      ...m,
      label: m.month.slice(5),
    })) ?? [];

  const domainData = stats.charts.profilesByDomain;
  const countryData = stats.charts.profilesByCountry;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h2 className="font-heading text-on-surface text-sm font-semibold tracking-wide uppercase">
          Tendances
        </h2>
        <p className="text-on-surface-variant text-xs">
          Évolution des inscriptions, revenus et répartition des profils.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Inscriptions candidats"
          description="Nouveaux comptes candidats par jour"
          className="xl:col-span-2"
        >
          {signupData.length === 0 ? (
            <ChartEmpty message="Aucune inscription sur la période." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={signupData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="signupFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="var(--outline-variant)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "var(--on-surface-variant)" }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={24}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--on-surface-variant)" }}
                    width={36}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [Number(value).toLocaleString("fr-FR"), "Inscriptions"]}
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as { date?: string } | undefined;
                      return row?.date ?? "";
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    fill="url(#signupFill)"
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        {stats.canViewRevenue ? (
          <ChartCard
            title="Revenus par mois"
            description="Répartition recruteurs, candidats et publications"
            className="xl:col-span-2"
          >
            {revenueData.length === 0 ? (
              <ChartEmpty message="Aucun paiement réussi sur la période." />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid
                      stroke="var(--outline-variant)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: "var(--on-surface-variant)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "var(--on-surface-variant)" }}
                      width={56}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) =>
                        new Intl.NumberFormat("fr-FR", {
                          notation: "compact",
                          maximumFractionDigits: 1,
                        }).format(Number(v))
                      }
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, name) => [
                        formatXAF(Number(value)),
                        name === "recruiters"
                          ? "Recruteurs"
                          : name === "candidates"
                            ? "Candidats"
                            : "Publications",
                      ]}
                    />
                    <Legend
                      formatter={(value) =>
                        value === "recruiters"
                          ? "Recruteurs"
                          : value === "candidates"
                            ? "Candidats"
                            : "Publications"
                      }
                    />
                    <Bar
                      dataKey="recruiters"
                      stackId="rev"
                      fill="var(--primary)"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar dataKey="candidates" stackId="rev" fill="var(--secondary)" />
                    <Bar
                      dataKey="publications"
                      stackId="rev"
                      fill="var(--tertiary)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>
        ) : null}

        <ChartCard title="Profils par domaine" description="Répartition des profils candidats">
          {domainData.length === 0 ? (
            <ChartEmpty message="Aucune donnée." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={domainData}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                    stroke="var(--surface-container-lowest)"
                    strokeWidth={2}
                  >
                    {domainData.map((_, index) => (
                      <Cell
                        key={domainData[index]?.id ?? index}
                        fill={DOMAIN_COLORS[index % DOMAIN_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, name) => [
                      Number(value).toLocaleString("fr-FR"),
                      String(name),
                    ]}
                  />
                  <Legend
                    layout="vertical"
                    align="right"
                    verticalAlign="middle"
                    wrapperStyle={{ fontSize: 11, maxWidth: 140 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard title="Profils par pays" description="Top pays représentés">
          {countryData.length === 0 ? (
            <ChartEmpty message="Aucune donnée." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={countryData}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="var(--outline-variant)"
                    strokeDasharray="3 3"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--on-surface-variant)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={100}
                    tick={{ fontSize: 11, fill: "var(--on-surface-variant)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [Number(value).toLocaleString("fr-FR"), "Profils"]}
                  />
                  <Bar dataKey="count" fill="var(--primary)" radius={[0, 6, 6, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
