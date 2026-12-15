"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight, Lock, MapPin, Users } from "lucide-react";
import Link from "next/link";

import { AdminDataTable } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import type { AdminOffersListResponse } from "@/schemas/admin-offers";

type Row = AdminOffersListResponse["items"][number];

const STATUS_LABELS: Record<Row["status"], string> = {
  DRAFT: "Brouillon",
  PENDING_REVIEW: "En validation",
  PUBLISHED: "Publiée",
  SUSPENDED: "Suspendue",
  CLOSED: "Clôturée",
  EXPIRED: "Expirée",
};

function statusVariant(status: Row["status"]) {
  switch (status) {
    case "PUBLISHED":
      return "available" as const;
    case "PENDING_REVIEW":
      return "pending" as const;
    case "SUSPENDED":
    case "CLOSED":
    case "EXPIRED":
      return "rejected" as const;
    default:
      return "outline" as const;
  }
}

function initials(title: string): string {
  const parts = title.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

const columns: ColumnDef<Row, unknown>[] = [
  {
    accessorKey: "title",
    header: "Offre",
    cell: ({ row }) => (
      <Link
        href={`/admin/offres/${row.original.id}`}
        className="group flex min-w-0 items-center gap-3"
      >
        <span
          className="bg-primary/10 font-heading text-primary inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
          aria-hidden
        >
          {initials(row.original.title)}
        </span>
        <span className="min-w-0">
          <span className="text-on-surface group-hover:text-primary block truncate font-medium">
            {row.original.title}
          </span>
          <span className="text-on-surface-variant mt-0.5 block truncate text-xs">
            {row.original.organizationName}
          </span>
        </span>
      </Link>
    ),
  },
  {
    accessorKey: "status",
    header: "Statut",
    cell: ({ getValue }) => {
      const status = getValue() as Row["status"];
      return <Badge variant={statusVariant(status)}>{STATUS_LABELS[status]}</Badge>;
    },
  },
  {
    accessorKey: "domainLabel",
    header: "Domaine",
    cell: ({ getValue }) => {
      const label = getValue() as string | null;
      if (!label) return <span className="text-on-surface-variant">—</span>;
      return (
        <span
          className="bg-surface-container text-on-surface inline-block max-w-[140px] truncate rounded-md px-2 py-0.5 text-xs font-medium"
          title={label}
        >
          {label}
        </span>
      );
    },
  },
  {
    accessorKey: "countryLabel",
    header: "Lieu",
    cell: ({ row }) => {
      const country = row.original.countryLabel;
      const confidential = row.original.diffusionMode === "CONFIDENTIAL";
      if (!country && !confidential) {
        return <span className="text-on-surface-variant">—</span>;
      }
      return (
        <div className="flex flex-col gap-1">
          {country ? (
            <span className="text-on-surface-variant inline-flex items-center gap-1.5 text-sm">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{country}</span>
            </span>
          ) : null}
          {confidential ? (
            <span className="text-on-surface-variant inline-flex items-center gap-1 text-xs">
              <Lock className="size-3" aria-hidden />
              Confidentielle
            </span>
          ) : null}
        </div>
      );
    },
  },
  {
    accessorKey: "applicationsCount",
    header: "Candidatures",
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
    accessorKey: "createdAt",
    header: "Créée le",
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
        href={`/admin/offres/${row.original.id}`}
        className="text-on-surface-variant hover:bg-surface-container hover:text-primary inline-flex size-8 items-center justify-center rounded-md transition-colors"
        aria-label={`Ouvrir ${row.original.title}`}
      >
        <ChevronRight className="size-4" />
      </Link>
    ),
  },
];

export function OffersTable({ items }: { items: Row[] }) {
  return (
    <AdminDataTable
      columns={columns}
      data={items}
      emptyMessage="Aucune offre ne correspond aux filtres."
    />
  );
}
