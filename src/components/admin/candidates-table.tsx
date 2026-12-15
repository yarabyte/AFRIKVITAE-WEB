"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight, Eye, EyeOff, MapPin } from "lucide-react";
import Link from "next/link";

import { AdminDataTable } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AdminCandidatesListResponse } from "@/schemas/admin-candidates";

type Row = AdminCandidatesListResponse["items"][number];

const MODERATION_LABELS: Record<Row["moderationStatus"], string> = {
  PENDING: "En attente",
  APPROVED: "Approuvé",
  REJECTED: "Rejeté",
};

function initials(firstName: string, lastName: string): string {
  const a = firstName.trim()[0] ?? "";
  const b = lastName.trim()[0] ?? "";
  const value = `${a}${b}`.toUpperCase();
  return value || "?";
}

function CompletenessBar({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  const tone = clamped >= 80 ? "bg-tertiary" : clamped >= 50 ? "bg-secondary" : "bg-outline";

  return (
    <div className="min-w-[88px]">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-on-surface font-mono text-sm font-semibold tabular-nums">
          {clamped}&nbsp;%
        </span>
      </div>
      <div className="bg-surface-container-high h-1.5 overflow-hidden rounded-full">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}

const columns: ColumnDef<Row, unknown>[] = [
  {
    id: "candidate",
    header: "Candidat",
    cell: ({ row }) => {
      const fullName = `${row.original.firstName} ${row.original.lastName}`.trim();
      return (
        <Link
          href={`/admin/candidats/${row.original.id}`}
          className="group flex min-w-0 items-center gap-3"
        >
          <span
            className="bg-primary/10 font-heading text-primary inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
            aria-hidden
          >
            {initials(row.original.firstName, row.original.lastName)}
          </span>
          <span className="min-w-0">
            <span className="text-on-surface group-hover:text-primary block truncate font-medium">
              {fullName}
            </span>
            <span className="text-on-surface-variant mt-0.5 block truncate text-xs">
              {row.original.headline ?? "Sans titre professionnel"}
            </span>
          </span>
        </Link>
      );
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
    id: "location",
    header: "Lieu",
    cell: ({ row }) => {
      const city = row.original.cityLabel;
      const country = row.original.countryLabel;
      if (!city && !country) {
        return <span className="text-on-surface-variant">—</span>;
      }
      return (
        <span className="text-on-surface-variant inline-flex max-w-[160px] items-center gap-1.5 text-sm">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{[city, country].filter(Boolean).join(", ")}</span>
        </span>
      );
    },
  },
  {
    accessorKey: "completeness",
    header: "Complétude",
    cell: ({ getValue }) => <CompletenessBar value={getValue() as number} />,
  },
  {
    accessorKey: "moderationStatus",
    header: "Modération",
    cell: ({ getValue }) => {
      const status = getValue() as Row["moderationStatus"];
      const variant =
        status === "APPROVED" ? "available" : status === "REJECTED" ? "rejected" : "pending";
      return <Badge variant={variant}>{MODERATION_LABELS[status]}</Badge>;
    },
  },
  {
    accessorKey: "isSearchable",
    header: "Visibilité",
    cell: ({ getValue }) => {
      const visible = getValue() as boolean;
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-sm",
            visible ? "text-tertiary" : "text-on-surface-variant",
          )}
        >
          {visible ? (
            <Eye className="size-3.5" aria-hidden />
          ) : (
            <EyeOff className="size-3.5" aria-hidden />
          )}
          {visible ? "Visible" : "Masqué"}
        </span>
      );
    },
  },
  {
    accessorKey: "badges",
    header: "Badges",
    cell: ({ getValue }) => {
      const badges = getValue() as string[];
      if (!badges.length) {
        return <span className="text-on-surface-variant">—</span>;
      }
      return (
        <div className="flex max-w-[180px] flex-wrap gap-1">
          {badges.slice(0, 2).map((badge) => (
            <Badge key={badge} variant="premium">
              {badge}
            </Badge>
          ))}
          {badges.length > 2 ? <Badge variant="pending">+{badges.length - 2}</Badge> : null}
        </div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: "Inscription",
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
    cell: ({ row }) => {
      const fullName = `${row.original.firstName} ${row.original.lastName}`.trim();
      return (
        <Link
          href={`/admin/candidats/${row.original.id}`}
          className="text-on-surface-variant hover:bg-surface-container hover:text-primary inline-flex size-8 items-center justify-center rounded-md transition-colors"
          aria-label={`Ouvrir ${fullName}`}
        >
          <ChevronRight className="size-4" />
        </Link>
      );
    },
  },
];

export function CandidatesTable({ items }: { items: Row[] }) {
  return (
    <AdminDataTable
      columns={columns}
      data={items}
      emptyMessage="Aucun candidat ne correspond aux filtres."
    />
  );
}
