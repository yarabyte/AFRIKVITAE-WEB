"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Briefcase, ChevronRight, MapPin, Users } from "lucide-react";
import Link from "next/link";

import { AdminDataTable } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import type { AdminOrganizationsListResponse } from "@/schemas/admin-organizations";

type Row = AdminOrganizationsListResponse["items"][number];

const VERIFICATION_LABELS: Record<Row["verificationStatus"], string> = {
  PENDING: "En attente",
  VERIFIED: "Vérifiée",
  REJECTED: "Refusée",
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

const columns: ColumnDef<Row, unknown>[] = [
  {
    accessorKey: "name",
    header: "Organisation",
    cell: ({ row }) => (
      <Link
        href={`/admin/organisations/${row.original.id}`}
        className="group flex min-w-0 items-center gap-3"
      >
        <span
          className="bg-primary/10 font-heading text-primary inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
          aria-hidden
        >
          {initials(row.original.name)}
        </span>
        <span className="min-w-0">
          <span className="text-on-surface group-hover:text-primary block truncate font-medium">
            {row.original.name}
          </span>
          <span className="text-on-surface-variant mt-0.5 block truncate text-xs">
            {row.original.sectorLabel ?? "Secteur non renseigné"}
          </span>
        </span>
      </Link>
    ),
  },
  {
    accessorKey: "countryLabel",
    header: "Pays",
    cell: ({ getValue }) => {
      const country = getValue() as string | null;
      if (!country) return <span className="text-on-surface-variant">—</span>;
      return (
        <span className="text-on-surface-variant inline-flex items-center gap-1.5 text-sm">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{country}</span>
        </span>
      );
    },
  },
  {
    accessorKey: "verificationStatus",
    header: "Vérification",
    cell: ({ getValue }) => {
      const status = getValue() as Row["verificationStatus"];
      const variant =
        status === "VERIFIED" ? "verified" : status === "REJECTED" ? "rejected" : "pending";
      return <Badge variant={variant}>{VERIFICATION_LABELS[status]}</Badge>;
    },
  },
  {
    accessorKey: "planNameFr",
    header: "Plan",
    cell: ({ row }) => {
      const label = row.original.planNameFr ?? row.original.planCode;
      if (!label) return <span className="text-on-surface-variant">—</span>;
      return <Badge variant="secondary">{label}</Badge>;
    },
  },
  {
    accessorKey: "membersCount",
    header: "Membres",
    cell: ({ getValue }) => (
      <span className="text-on-surface-variant inline-flex items-center gap-1.5 text-sm">
        <Users className="size-3.5" aria-hidden />
        <span className="text-on-surface font-mono tabular-nums">
          {(getValue() as number).toLocaleString("fr-FR")}
        </span>
      </span>
    ),
  },
  {
    accessorKey: "offersCount",
    header: "Offres",
    cell: ({ getValue }) => (
      <span className="text-on-surface-variant inline-flex items-center gap-1.5 text-sm">
        <Briefcase className="size-3.5" aria-hidden />
        <span className="text-on-surface font-mono tabular-nums">
          {(getValue() as number).toLocaleString("fr-FR")}
        </span>
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Création",
    cell: ({ getValue }) => (
      <span className="text-on-surface-variant font-mono text-sm tabular-nums">
        {new Date(getValue() as string).toLocaleDateString("fr-FR", {
          timeZone: "Africa/Douala",
        })}
      </span>
    ),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => (
      <Link
        href={`/admin/organisations/${row.original.id}`}
        className="text-on-surface-variant hover:bg-surface-container hover:text-primary inline-flex size-8 items-center justify-center rounded-md transition-colors"
        aria-label={`Ouvrir ${row.original.name}`}
      >
        <ChevronRight className="size-4" />
      </Link>
    ),
  },
];

export function OrganizationsTable({ items }: { items: Row[] }) {
  return (
    <AdminDataTable
      columns={columns}
      data={items}
      emptyMessage="Aucune organisation ne correspond aux filtres."
    />
  );
}
