"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, ChevronRight, CircleDashed } from "lucide-react";
import Link from "next/link";

import { AdminDataTable } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AdminUsersListResponse } from "@/schemas/admin-users";

type Row = AdminUsersListResponse["items"][number];

const ROLE_LABELS: Record<NonNullable<Row["role"]>, string> = {
  CANDIDATE: "Candidat",
  RECRUITER: "Recruteur",
  MODERATOR: "Modérateur",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super-admin",
};

const STATUS_LABELS: Record<Row["status"], string> = {
  ACTIVE: "Actif",
  SUSPENDED: "Suspendu",
  DEACTIVATED: "Désactivé",
  DELETED: "Supprimé",
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

function roleVariant(
  role: Row["role"],
): "default" | "secondary" | "outline" | "reviewing" | "pending" {
  switch (role) {
    case "SUPER_ADMIN":
    case "ADMIN":
      return "default";
    case "MODERATOR":
      return "reviewing";
    case "RECRUITER":
      return "secondary";
    case "CANDIDATE":
      return "outline";
    default:
      return "pending";
  }
}

const columns: ColumnDef<Row, unknown>[] = [
  {
    accessorKey: "name",
    header: "Utilisateur",
    cell: ({ row }) => (
      <Link
        href={`/admin/utilisateurs/${row.original.id}`}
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
            {row.original.email}
          </span>
        </span>
      </Link>
    ),
  },
  {
    accessorKey: "role",
    header: "Rôle",
    cell: ({ getValue }) => {
      const role = getValue() as Row["role"];
      if (!role) return <span className="text-on-surface-variant">—</span>;
      return <Badge variant={roleVariant(role)}>{ROLE_LABELS[role]}</Badge>;
    },
  },
  {
    accessorKey: "status",
    header: "Statut",
    cell: ({ getValue }) => {
      const status = getValue() as Row["status"];
      const variant =
        status === "ACTIVE"
          ? "available"
          : status === "SUSPENDED" || status === "DELETED"
            ? "rejected"
            : "pending";
      return <Badge variant={variant}>{STATUS_LABELS[status]}</Badge>;
    },
  },
  {
    accessorKey: "emailVerified",
    header: "E-mail",
    cell: ({ getValue }) => {
      const verified = getValue() as boolean;
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-sm",
            verified ? "text-tertiary" : "text-on-surface-variant",
          )}
        >
          {verified ? (
            <CheckCircle2 className="size-3.5" aria-hidden />
          ) : (
            <CircleDashed className="size-3.5" aria-hidden />
          )}
          {verified ? "Vérifié" : "Non vérifié"}
        </span>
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
    cell: ({ row }) => (
      <Link
        href={`/admin/utilisateurs/${row.original.id}`}
        className="text-on-surface-variant hover:bg-surface-container hover:text-primary inline-flex size-8 items-center justify-center rounded-md transition-colors"
        aria-label={`Ouvrir ${row.original.name}`}
      >
        <ChevronRight className="size-4" />
      </Link>
    ),
  },
];

export function UsersTable({ items }: { items: Row[] }) {
  return (
    <AdminDataTable
      columns={columns}
      data={items}
      emptyMessage="Aucun utilisateur ne correspond aux filtres."
    />
  );
}
