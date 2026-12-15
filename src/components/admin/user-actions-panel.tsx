"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  changeRoleAction,
  deleteUserAction,
  forceVerifyEmailAction,
  reactivateUserAction,
  revokeSessionsAction,
  suspendUserAction,
  triggerPasswordResetAction,
} from "@/app/admin/utilisateurs/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UserRole, UserStatus } from "@/generated/prisma/client";

type UserActionsPanelProps = {
  userId: string;
  status: UserStatus;
  emailVerified: boolean;
  role: UserRole | null;
  viewerRole: UserRole | null;
  isSelf: boolean;
};

export function UserActionsPanel({
  userId,
  status,
  emailVerified,
  role,
  viewerRole,
  isSelf,
}: UserActionsPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<UserRole>(role ?? "CANDIDATE");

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
      setReason("");
      router.refresh();
    });
  }

  return (
    <div className="border-outline-variant bg-surface-container-lowest space-y-4 rounded-lg border p-4">
      <h2 className="font-heading text-on-surface text-lg font-semibold">Actions</h2>

      <div className="space-y-1.5">
        <Label htmlFor="reason">Motif (suspendre / réactiver / supprimer)</Label>
        <Input
          id="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Motif obligatoire pour certaines actions"
          disabled={pending}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {status !== "SUSPENDED" && status !== "DELETED" && !isSelf ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => suspendUserAction(userId, reason), "Compte suspendu.")}
          >
            Suspendre
          </Button>
        ) : null}
        {(status === "SUSPENDED" || status === "DEACTIVATED") && !isSelf ? (
          <Button
            type="button"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => reactivateUserAction(userId, reason), "Compte réactivé.")}
          >
            Réactiver
          </Button>
        ) : null}
        {!emailVerified ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() =>
              run(() => forceVerifyEmailAction(userId), "E-mail marqué comme vérifié.")
            }
          >
            Forcer vérification e-mail
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() =>
            run(() => triggerPasswordResetAction(userId), "Code de réinitialisation envoyé.")
          }
        >
          Réinitialiser mot de passe
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => run(() => revokeSessionsAction(userId), "Sessions révoquées.")}
        >
          Révoquer les sessions
        </Button>
        {status !== "DELETED" && !isSelf ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pending || reason.trim().length < 3}
            onClick={() => run(() => deleteUserAction(userId, reason), "Compte supprimé (RGPD).")}
          >
            Supprimer (RGPD)
          </Button>
        ) : null}
      </div>

      {viewerRole === "SUPER_ADMIN" && !isSelf ? (
        <div className="border-outline-variant flex flex-wrap items-end gap-2 border-t pt-4">
          <div className="space-y-1.5">
            <Label htmlFor="role">Changer le rôle</Label>
            <select
              id="role"
              className="border-input flex h-9 rounded-md border bg-transparent px-3 text-sm"
              value={newRole}
              disabled={pending}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
            >
              {(["CANDIDATE", "RECRUITER", "MODERATOR", "ADMIN", "SUPER_ADMIN"] as UserRole[]).map(
                (r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ),
              )}
            </select>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={pending || newRole === role}
            onClick={() => run(() => changeRoleAction(userId, newRole), "Rôle mis à jour.")}
          >
            Enregistrer le rôle
          </Button>
        </div>
      ) : null}

      {message ? <p className="text-tertiary text-sm">{message}</p> : null}
      {error ? <p className="text-error text-sm">{error}</p> : null}
    </div>
  );
}
