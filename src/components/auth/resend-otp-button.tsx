"use client";

import { useEffect, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { cn } from "@/lib/utils";

const RESEND_COOLDOWN_SEC = 45;

type ResendOtpButtonProps = {
  email: string;
  type: "email-verification" | "forget-password";
  className?: string;
  initialCooldown?: number;
};

export function ResendOtpButton({
  email,
  type,
  className,
  initialCooldown = RESEND_COOLDOWN_SEC,
}: ResendOtpButtonProps) {
  const [secondsLeft, setSecondsLeft] = useState(initialCooldown);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  async function handleResend() {
    if (secondsLeft > 0 || pending) return;
    setPending(true);
    setError(null);
    const result = await authClient.emailOtp.sendVerificationOtp({
      email,
      type,
    });
    setPending(false);
    if (result.error) {
      setError(getAuthErrorMessage(result.error));
      return;
    }
    setSecondsLeft(RESEND_COOLDOWN_SEC);
  }

  const disabled = secondsLeft > 0 || pending;

  return (
    <div className={cn("text-right", className)}>
      <button
        type="button"
        className={cn(
          "text-xs font-semibold",
          disabled ? "text-on-surface-variant" : "text-primary hover:underline",
        )}
        disabled={disabled}
        onClick={() => void handleResend()}
      >
        {secondsLeft > 0 ? `Renvoyer (${secondsLeft} s)` : pending ? "Envoi…" : "Renvoyer"}
      </button>
      {error ? <p className="text-error mt-1 text-xs">{error}</p> : null}
    </div>
  );
}
