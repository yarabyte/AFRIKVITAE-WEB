"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useForm } from "react-hook-form";

import { OtpInput } from "@/components/auth/otp-input";
import { PasswordField } from "@/components/auth/password-field";
import { ResendOtpButton } from "@/components/auth/resend-otp-button";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import {
  forgotPasswordEmailSchema,
  forgotPasswordResetSchema,
  type ForgotPasswordResetValues,
} from "@/schemas/auth-forms";
import type { z } from "zod";

type Step = "email" | "reset" | "done";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const emailForm = useForm<z.infer<typeof forgotPasswordEmailSchema>>({
    resolver: zodResolver(forgotPasswordEmailSchema),
    defaultValues: { email: "" },
  });

  const resetForm = useForm<ForgotPasswordResetValues>({
    resolver: zodResolver(forgotPasswordResetSchema),
    defaultValues: {
      email: "",
      otp: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function requestOtp(values: z.infer<typeof forgotPasswordEmailSchema>) {
    setFormError(null);
    const result = await authClient.emailOtp.requestPasswordReset({
      email: values.email,
    });
    if (result.error) {
      setFormError(getAuthErrorMessage(result.error));
      return;
    }
    setEmail(values.email);
    resetForm.setValue("email", values.email);
    setStep("reset");
  }

  async function submitReset(values: ForgotPasswordResetValues) {
    setFormError(null);
    const result = await authClient.emailOtp.resetPassword({
      email: values.email,
      otp: values.otp,
      password: values.password,
    });
    if (result.error) {
      setFormError(getAuthErrorMessage(result.error));
      return;
    }
    setStep("done");
  }

  if (step === "done") {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-on-surface text-2xl font-bold">
            Mot de passe mis à jour
          </h1>
          <p className="text-on-surface-variant text-sm">
            Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
          </p>
        </div>
        <Button asChild className="h-11 w-full">
          <Link href="/connexion">Se connecter</Link>
        </Button>
      </div>
    );
  }

  if (step === "reset") {
    const pending = resetForm.formState.isSubmitting;
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-on-surface text-2xl font-bold">Nouveau mot de passe</h1>
          <p className="text-on-surface-variant text-sm text-pretty">
            Saisissez le code reçu à <span className="text-on-surface font-medium">{email}</span>{" "}
            puis choisissez un nouveau mot de passe.
          </p>
        </div>

        <Form {...resetForm}>
          <form
            className="flex flex-col gap-4"
            onSubmit={resetForm.handleSubmit(submitReset)}
            noValidate
          >
            <section className="border-outline-variant bg-surface-container-low flex flex-col gap-3 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-on-surface text-xs font-semibold">Code de vérification</span>
                <ResendOtpButton email={email} type="forget-password" />
              </div>
              <OtpInput
                value={otp}
                onChange={(value) => {
                  setOtp(value);
                  resetForm.setValue("otp", value, { shouldValidate: value.length === 6 });
                }}
                disabled={pending}
              />
              <FormField
                control={resetForm.control}
                name="otp"
                render={() => (
                  <FormItem>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </section>

            <PasswordField
              control={resetForm.control}
              name="password"
              label="Nouveau mot de passe"
              showHint
              autoComplete="new-password"
            />
            <PasswordField
              control={resetForm.control}
              name="confirmPassword"
              label="Confirmer le mot de passe"
              autoComplete="new-password"
            />

            {formError ? (
              <p className="text-error text-sm" role="alert">
                {formError}
              </p>
            ) : null}

            <Button type="submit" className="h-11 w-full" disabled={pending || otp.length !== 6}>
              {pending ? "Enregistrement…" : "Enregistrer le mot de passe"}
            </Button>
          </form>
        </Form>
      </div>
    );
  }

  const pending = emailForm.formState.isSubmitting;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-on-surface text-2xl font-bold">Mot de passe oublié</h1>
        <p className="text-on-surface-variant text-sm text-pretty">
          Indiquez votre adresse e-mail : nous vous enverrons un code à 6 chiffres pour
          réinitialiser votre mot de passe.
        </p>
      </div>

      <Form {...emailForm}>
        <form
          className="flex flex-col gap-4"
          onSubmit={emailForm.handleSubmit(requestOtp)}
          noValidate
        >
          <FormField
            control={emailForm.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Adresse e-mail</FormLabel>
                <div className="relative flex items-center">
                  <Mail
                    className="text-outline pointer-events-none absolute left-3 z-10 size-5"
                    aria-hidden
                  />
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      className="bg-surface-container-lowest h-11 pl-10"
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {formError ? (
            <p className="text-error text-sm" role="alert">
              {formError}
            </p>
          ) : null}

          <Button type="submit" className="h-11 w-full" disabled={pending}>
            {pending ? "Envoi…" : "Envoyer le code"}
          </Button>

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => router.push("/connexion")}
          >
            Retour à la connexion
          </Button>
        </form>
      </Form>
    </div>
  );
}
