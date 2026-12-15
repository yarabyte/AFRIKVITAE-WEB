"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useForm } from "react-hook-form";

import { PasswordField } from "@/components/auth/password-field";
import { SocialButtons } from "@/components/auth/social-buttons";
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
import { Separator } from "@/components/ui/separator";
import { apiFetch } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { resolvePostAuthPath } from "@/lib/auth-redirect";
import { signInFormSchema, type SignInFormValues } from "@/schemas/auth-forms";
import type { MeResponse } from "@/schemas/me";

type SignInFormProps = {
  nextPath?: string | null;
  socialLoginEnabled?: boolean;
};

export function SignInForm({ nextPath, socialLoginEnabled = false }: SignInFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInFormSchema),
    defaultValues: { email: "", password: "" },
  });

  const pending = form.formState.isSubmitting;

  async function onSubmit(values: SignInFormValues) {
    setFormError(null);
    const result = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      setFormError(getAuthErrorMessage(result.error));
      return;
    }

    try {
      const me = await apiFetch<MeResponse>("/api/v1/me");
      const destination = resolvePostAuthPath(me, nextPath);
      router.replace(destination);
      router.refresh();
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    }
  }

  return (
    <Form {...form}>
      <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormField
          control={form.control}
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

        <div className="relative">
          <Link
            href="/mot-de-passe-oublie"
            className="text-primary absolute top-0 right-0 z-10 text-xs font-semibold hover:underline"
          >
            Mot de passe oublié ?
          </Link>
          <PasswordField control={form.control} name="password" />
        </div>

        {formError ? (
          <p className="text-error text-sm" role="alert">
            {formError}
          </p>
        ) : null}

        <Button type="submit" className="mt-1 h-11 w-full" disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
      </form>

      <div className="mt-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-on-surface-variant text-xs">ou continuer avec</span>
        <Separator className="flex-1" />
      </div>

      <div className="mt-4">
        <SocialButtons socialLoginEnabled={socialLoginEnabled} />
      </div>
    </Form>
  );
}
