"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/auth-errors";

type SignOutButtonProps = {
  className?: string;
  buttonClassName?: string;
  label?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  showIcon?: boolean;
};

export function SignOutButton({
  className,
  buttonClassName,
  label = "Se déconnecter",
  variant = "secondary",
  size = "default",
  showIcon = false,
}: SignOutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setPending(true);
    setError(null);
    const result = await authClient.signOut();
    if (result.error) {
      setError(getAuthErrorMessage(result.error));
      setPending(false);
      return;
    }
    router.replace("/connexion");
    router.refresh();
  }

  return (
    <div className={className}>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={buttonClassName}
        disabled={pending}
        onClick={() => void handleSignOut()}
        data-testid="sign-out"
      >
        {showIcon ? <LogOut aria-hidden /> : null}
        {pending ? "Déconnexion…" : label}
      </Button>
      {error ? <p className="text-error mt-2 text-sm">{error}</p> : null}
    </div>
  );
}
