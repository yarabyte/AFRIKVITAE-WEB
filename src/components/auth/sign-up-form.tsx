"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";

import { AuthShell } from "@/components/auth/auth-shell";
import { OtpInput } from "@/components/auth/otp-input";
import { PasswordField } from "@/components/auth/password-field";
import { ResendOtpButton } from "@/components/auth/resend-otp-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage, getAuthFieldErrors } from "@/lib/auth-errors";
import { isPublicWebmail } from "@/lib/webmail";
import {
  candidateSignUpStep1Schema,
  recruiterSignUpStep1Schema,
  type CandidateSignUpStep1Values,
  type RecruiterSignUpStep1Values,
} from "@/schemas/auth-forms";
import type { OnboardingRoleBody } from "@/schemas/onboarding";

export type DomainOption = {
  id: string;
  code: string;
  nameFr: string;
};

export type CountryOption = {
  id: string;
  nameFr: string;
  cities: Array<{ id: string; nameFr: string }>;
};

type SignUpFormProps = {
  role: "CANDIDATE" | "RECRUITER";
  domains: DomainOption[];
  countries: CountryOption[];
};

type PendingCandidate = CandidateSignUpStep1Values & { role: "CANDIDATE" };
type PendingRecruiter = RecruiterSignUpStep1Values & { role: "RECRUITER" };
type PendingSignup = PendingCandidate | PendingRecruiter;

const inputClassName = "h-11 bg-surface-container-lowest";

export function SignUpForm({ role, domains, countries }: SignUpFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [pendingData, setPendingData] = useState<PendingSignup | null>(null);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpPending, setOtpPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const candidateForm = useForm<CandidateSignUpStep1Values>({
    resolver: zodResolver(candidateSignUpStep1Schema),
    defaultValues: {
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      primaryDomainId: "",
      acceptTerms: false,
    },
  });

  const recruiterForm = useForm<RecruiterSignUpStep1Values>({
    resolver: zodResolver(recruiterSignUpStep1Schema),
    defaultValues: {
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      organizationName: "",
      sectorDomainId: "",
      countryId: "",
      cityId: "",
      website: "",
      acceptTerms: false,
    },
  });

  const recruiterCountryId = recruiterForm.watch("countryId");
  const recruiterEmail = recruiterForm.watch("email");
  const cities = useMemo(() => {
    const country = countries.find((item) => item.id === recruiterCountryId);
    return country?.cities ?? [];
  }, [countries, recruiterCountryId]);

  const showWebmailWarning =
    role === "RECRUITER" && recruiterEmail.includes("@") && isPublicWebmail(recruiterEmail);

  const stepLabel =
    role === "CANDIDATE"
      ? `Étape ${step} / 2 · Compte Candidat`
      : `Étape ${step} / 2 · Compte Recruteur`;

  async function submitCandidate(values: CandidateSignUpStep1Values) {
    setFormError(null);
    const name = `${values.firstName} ${values.lastName}`.trim();
    const result = await authClient.signUp.email({
      email: values.email,
      password: values.password,
      name,
      intendedRole: "CANDIDATE",
    } as Parameters<typeof authClient.signUp.email>[0] & { intendedRole: "CANDIDATE" });

    if (result.error) {
      applyAuthError(candidateForm, result.error);
      return;
    }

    setPendingData({ ...values, role: "CANDIDATE" });
    setStep(2);
  }

  async function submitRecruiter(values: RecruiterSignUpStep1Values) {
    setFormError(null);
    const name = `${values.firstName} ${values.lastName}`.trim();
    const result = await authClient.signUp.email({
      email: values.email,
      password: values.password,
      name,
      intendedRole: "RECRUITER",
    } as Parameters<typeof authClient.signUp.email>[0] & { intendedRole: "RECRUITER" });

    if (result.error) {
      applyAuthError(recruiterForm, result.error);
      return;
    }

    setPendingData({ ...values, role: "RECRUITER" });
    setStep(2);
  }

  function applyAuthError(form: typeof candidateForm | typeof recruiterForm, error: unknown) {
    const message = getAuthErrorMessage(error);
    const fieldErrors = getAuthFieldErrors(error);
    if (fieldErrors) {
      for (const [field, messages] of Object.entries(fieldErrors)) {
        const first = messages[0];
        if (first) {
          form.setError(field as never, { message: first });
        }
      }
    }
    setFormError(message);
  }

  async function completeOnboarding(data: PendingSignup) {
    const body: OnboardingRoleBody =
      data.role === "CANDIDATE"
        ? {
            role: "CANDIDATE",
            primaryDomainId: data.primaryDomainId,
            firstName: data.firstName,
            lastName: data.lastName,
          }
        : {
            role: "RECRUITER",
            organizationName: data.organizationName,
            sectorDomainId: data.sectorDomainId,
            countryId: data.countryId,
            cityId: data.cityId,
            website: data.website?.trim() ? data.website.trim() : undefined,
            firstName: data.firstName,
            lastName: data.lastName,
          };

    await apiFetch("/api/v1/onboarding/role", {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  async function verifyOtp(code: string) {
    if (!pendingData || otpPending || code.length !== 6) return;
    setOtpPending(true);
    setOtpError(null);

    const result = await authClient.emailOtp.verifyEmail({
      email: pendingData.email,
      otp: code,
    });

    if (result.error) {
      setOtpError(getAuthErrorMessage(result.error));
      setOtpPending(false);
      return;
    }

    try {
      await completeOnboarding(pendingData);
      if (pendingData.role === "CANDIDATE") {
        router.replace("/espace-candidat/profil");
      } else {
        router.replace("/espace-recruteur");
      }
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setOtpError(error.message);
      } else {
        setOtpError(getAuthErrorMessage(error));
      }
      setOtpPending(false);
    }
  }

  const shell = (children: React.ReactNode) => (
    <AuthShell
      backHref="/inscription"
      onBack={
        step === 2
          ? () => {
              setStep(1);
              setOtp("");
              setOtpError(null);
            }
          : undefined
      }
      stepLabel={stepLabel}
      stepCurrent={step}
      stepTotal={2}
      cover
      coverTitle={
        role === "CANDIDATE"
          ? "Valorisez vos compétences auprès des bons recruteurs"
          : "Trouvez les expertises africaines dont vous avez besoin"
      }
      coverSubtitle={
        role === "CANDIDATE"
          ? "Inscription gratuite. Vos coordonnées restent protégées jusqu’à votre accord."
          : "Créez le compte de votre organisation et démarrez en formule Découverte."
      }
    >
      {children}
    </AuthShell>
  );

  if (step === 2 && pendingData) {
    return shell(
      <div className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="bg-primary-container/15 text-primary flex size-12 items-center justify-center rounded-xl">
            <ShieldCheck className="size-6" aria-hidden />
          </span>
          <div className="flex flex-col gap-1.5">
            <h1 className="font-heading text-on-surface text-2xl font-bold tracking-tight sm:text-[2rem] sm:leading-tight">
              Vérifiez votre e-mail
            </h1>
            <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">
              Saisissez le code à 6 chiffres envoyé à{" "}
              <span className="text-on-surface font-medium">{pendingData.email}</span>.
            </p>
          </div>
        </div>

        <section className="border-outline-variant/60 bg-surface-container-low flex flex-col gap-3 rounded-xl border p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-on-surface text-xs font-semibold sm:text-sm">
              Code de vérification e-mail
            </span>
            <ResendOtpButton email={pendingData.email} type="email-verification" />
          </div>
          <OtpInput
            value={otp}
            onChange={setOtp}
            onComplete={(code) => void verifyOtp(code)}
            disabled={otpPending}
          />
          {otpError ? (
            <p className="text-error text-sm" role="alert">
              {otpError}
            </p>
          ) : null}
        </section>

        <Button
          type="button"
          className="h-11 w-full"
          disabled={otp.length !== 6 || otpPending}
          onClick={() => void verifyOtp(otp)}
        >
          {otpPending
            ? "Validation…"
            : role === "CANDIDATE"
              ? "Valider et compléter mon profil"
              : "Valider et accéder à la recherche"}
        </Button>
      </div>,
    );
  }

  if (role === "CANDIDATE") {
    const pending = candidateForm.formState.isSubmitting;
    return shell(
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Badge variant="available" className="w-fit">
            Gratuit
          </Badge>
          <h1 className="font-heading text-on-surface text-2xl font-bold tracking-tight sm:text-[2rem] sm:leading-tight">
            Créer votre compte
          </h1>
          <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">
            Inscription gratuite pour valoriser vos compétences auprès des recruteurs africains et
            internationaux.
          </p>
        </div>

        <Form {...candidateForm}>
          <form
            className="flex flex-col gap-4"
            onSubmit={candidateForm.handleSubmit(submitCandidate)}
            noValidate
          >
            <FormField
              control={candidateForm.control}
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
                        className={`${inputClassName} pl-10`}
                      />
                    </FormControl>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <PasswordField
              control={candidateForm.control}
              name="password"
              showHint
              autoComplete="new-password"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={candidateForm.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prénom</FormLabel>
                    <FormControl>
                      <Input {...field} autoComplete="given-name" className={inputClassName} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={candidateForm.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom</FormLabel>
                    <FormControl>
                      <Input {...field} autoComplete="family-name" className={inputClassName} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={candidateForm.control}
              name="primaryDomainId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Domaine d&apos;expertise principal</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className={`w-full ${inputClassName}`}>
                        <SelectValue placeholder="Choisir un domaine" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {domains.map((domain) => (
                        <SelectItem key={domain.id} value={domain.id}>
                          {domain.code} — {domain.nameFr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={candidateForm.control}
              name="acceptTerms"
              render={({ field }) => (
                <FormItem className="bg-surface-container-low/70 ring-outline-variant/40 flex flex-row items-start gap-3 space-y-0 rounded-lg p-3 ring-1">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                      className="mt-0.5"
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="text-on-surface-variant font-normal text-pretty">
                      J&apos;accepte les{" "}
                      <Link href="/cgu" className="text-primary font-semibold hover:underline">
                        conditions générales
                      </Link>{" "}
                      et la{" "}
                      <Link
                        href="/confidentialite"
                        className="text-primary font-semibold hover:underline"
                      >
                        politique de protection des données
                      </Link>{" "}
                      d&apos;AFRIKVITAE.
                    </FormLabel>
                    <FormMessage />
                  </div>
                </FormItem>
              )}
            />

            {formError ? (
              <p className="text-error text-sm" role="alert">
                {formError}
              </p>
            ) : null}

            <Button type="submit" className="mt-1 h-11 w-full" disabled={pending}>
              {pending ? "Création…" : "Continuer"}
            </Button>

            <p className="text-on-surface-variant text-center text-sm">
              Déjà inscrit ?{" "}
              <Link href="/connexion" className="text-primary font-semibold hover:underline">
                Se connecter
              </Link>
            </p>
          </form>
        </Form>
      </div>,
    );
  }

  const pending = recruiterForm.formState.isSubmitting;
  return shell(
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Badge variant="notice" className="w-fit">
          Découverte
        </Badge>
        <h1 className="font-heading text-on-surface text-2xl font-bold tracking-tight sm:text-[2rem] sm:leading-tight">
          Créer un compte recruteur
        </h1>
        <p className="text-on-surface-variant text-sm leading-relaxed text-pretty">
          Inscription pour rechercher des talents et publier des offres sur AFRIKVITAE.
        </p>
      </div>

      <Form {...recruiterForm}>
        <form
          className="flex flex-col gap-4"
          onSubmit={recruiterForm.handleSubmit(submitRecruiter)}
          noValidate
        >
          <FormField
            control={recruiterForm.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail professionnel</FormLabel>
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
                      className={`${inputClassName} pl-10`}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {showWebmailWarning ? (
            <Alert className="border-secondary/30 bg-secondary-container/20 text-on-secondary-container">
              <AlertDescription>
                Vous utilisez une adresse webmail grand public. La vérification manuelle de votre
                organisation peut prendre plus de temps.
              </AlertDescription>
            </Alert>
          ) : null}

          <PasswordField
            control={recruiterForm.control}
            name="password"
            showHint
            autoComplete="new-password"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={recruiterForm.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Prénom</FormLabel>
                  <FormControl>
                    <Input {...field} autoComplete="given-name" className={inputClassName} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={recruiterForm.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom</FormLabel>
                  <FormControl>
                    <Input {...field} autoComplete="family-name" className={inputClassName} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="bg-surface-container-low/60 ring-outline-variant/40 rounded-xl p-3 ring-1 sm:p-4">
            <p className="text-on-surface-variant mb-3 text-xs font-semibold tracking-wide uppercase">
              Organisation
            </p>
            <div className="flex flex-col gap-4">
              <FormField
                control={recruiterForm.control}
                name="organizationName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom de l&apos;entreprise</FormLabel>
                    <FormControl>
                      <Input {...field} autoComplete="organization" className={inputClassName} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={recruiterForm.control}
                name="sectorDomainId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Secteur d&apos;activité</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={`w-full ${inputClassName}`}>
                          <SelectValue placeholder="Choisir un secteur" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {domains.map((domain) => (
                          <SelectItem key={domain.id} value={domain.id}>
                            {domain.code} — {domain.nameFr}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={recruiterForm.control}
                  name="countryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pays</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          recruiterForm.setValue("cityId", "");
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className={`w-full ${inputClassName}`}>
                            <SelectValue placeholder="Pays" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {countries.map((country) => (
                            <SelectItem key={country.id} value={country.id}>
                              {country.nameFr}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={recruiterForm.control}
                  name="cityId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ville</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={cities.length === 0}
                      >
                        <FormControl>
                          <SelectTrigger className={`w-full ${inputClassName}`}>
                            <SelectValue placeholder="Ville" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {cities.map((city) => (
                            <SelectItem key={city.id} value={city.id}>
                              {city.nameFr}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={recruiterForm.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Site web (optionnel)</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        inputMode="url"
                        placeholder="https://"
                        className={inputClassName}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <FormField
            control={recruiterForm.control}
            name="acceptTerms"
            render={({ field }) => (
              <FormItem className="bg-surface-container-low/70 ring-outline-variant/40 flex flex-row items-start gap-3 space-y-0 rounded-lg p-3 ring-1">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    className="mt-0.5"
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-on-surface-variant font-normal text-pretty">
                    J&apos;accepte les{" "}
                    <Link href="/cgu" className="text-primary font-semibold hover:underline">
                      conditions générales
                    </Link>{" "}
                    et la{" "}
                    <Link
                      href="/confidentialite"
                      className="text-primary font-semibold hover:underline"
                    >
                      politique de protection des données
                    </Link>{" "}
                    d&apos;AFRIKVITAE.
                  </FormLabel>
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />

          {formError ? (
            <p className="text-error text-sm" role="alert">
              {formError}
            </p>
          ) : null}

          <Button type="submit" className="mt-1 h-11 w-full" disabled={pending}>
            {pending ? "Création…" : "Continuer"}
          </Button>

          <p className="text-on-surface-variant text-center text-sm">
            Déjà inscrit ?{" "}
            <Link href="/connexion" className="text-primary font-semibold hover:underline">
              Se connecter
            </Link>
          </p>
        </form>
      </Form>
    </div>,
  );
}
