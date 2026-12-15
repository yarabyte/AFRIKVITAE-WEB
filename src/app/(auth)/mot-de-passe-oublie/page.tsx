import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  description: "Réinitialisez votre mot de passe AFRIKVITAE par code e-mail.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      backHref="/connexion"
      cover
      coverTitle="Retrouvez l'accès à votre compte"
      coverSubtitle="Nous vous enverrons un code de vérification pour définir un nouveau mot de passe."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
