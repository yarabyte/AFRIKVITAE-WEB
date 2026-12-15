"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  changeAdminRoleAction,
  deactivateAdminAction,
  inviteAdminAction,
} from "@/app/admin/equipe/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminTeamListResponse } from "@/schemas/admin-team";

type TeamPanelProps = {
  items: AdminTeamListResponse["items"];
  currentUserId: string;
};

export function TeamPanel({ items, currentUserId }: TeamPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"MODERATOR" | "ADMIN">("MODERATOR");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; message?: string }>, success: string) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message ?? "Échec.");
        return;
      }
      setMessage(success);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border p-4">
        <h2 className="font-heading text-lg font-semibold">Inviter un membre</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="invite-email">E-mail</Label>
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={pending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-name">Nom</Label>
            <Input
              id="invite-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={pending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invite-role">Rôle</Label>
            <select
              id="invite-role"
              className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              value={role}
              disabled={pending}
              onChange={(e) => setRole(e.target.value as "MODERATOR" | "ADMIN")}
            >
              <option value="MODERATOR">Modérateur</option>
              <option value="ADMIN">Administrateur</option>
            </select>
          </div>
        </div>
        <Button
          type="button"
          className="mt-3"
          size="sm"
          disabled={pending || !email.trim()}
          onClick={() =>
            run(
              () =>
                inviteAdminAction({
                  email,
                  name: name.trim() || undefined,
                  role,
                }),
              "Invitation envoyée.",
            )
          }
        >
          Inviter
        </Button>
      </section>

      <section className="border-outline-variant bg-surface-container-lowest rounded-lg border">
        <ul className="divide-outline-variant divide-y">
          {items.map((member) => {
            const isSelf = member.id === currentUserId;
            return (
              <li
                key={member.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Link
                    href={`/admin/utilisateurs/${member.id}`}
                    className="text-primary font-medium hover:underline"
                  >
                    {member.name}
                  </Link>
                  <p className="text-on-surface-variant text-sm">{member.email}</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Badge variant="outline">{member.role}</Badge>
                    <Badge
                      variant={
                        member.status === "ACTIVE"
                          ? "available"
                          : member.status === "DEACTIVATED"
                            ? "pending"
                            : "rejected"
                      }
                    >
                      {member.status}
                    </Badge>
                  </div>
                </div>
                {!isSelf ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      className="border-input flex h-9 rounded-md border bg-transparent px-3 text-sm"
                      defaultValue={member.role}
                      disabled={pending}
                      onChange={(e) => {
                        const next = e.target.value as "MODERATOR" | "ADMIN" | "SUPER_ADMIN";
                        if (next === member.role) return;
                        run(() => changeAdminRoleAction(member.id, next), "Rôle mis à jour.");
                      }}
                    >
                      <option value="MODERATOR">MODERATOR</option>
                      <option value="ADMIN">ADMIN</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    </select>
                    {member.status === "ACTIVE" ? (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={pending}
                        onClick={() =>
                          run(() => deactivateAdminAction(member.id), "Membre désactivé.")
                        }
                      >
                        Désactiver
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-on-surface-variant text-xs">Vous</p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {message ? <p className="text-tertiary text-sm">{message}</p> : null}
      {error ? <p className="text-error text-sm">{error}</p> : null}
    </div>
  );
}
