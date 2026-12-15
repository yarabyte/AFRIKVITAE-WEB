import Link from "next/link";
import { ArrowLeft, EyeOff, Scale, ShieldCheck } from "lucide-react";

import { Logo } from "@/components/afrikvitae/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  children: React.ReactNode;
  backHref?: string;
  onBack?: () => void;
  stepLabel?: string;
  stepCurrent?: number;
  stepTotal?: number;
  footer?: React.ReactNode;
  className?: string;
  /** Cover split on laptop+: brand panel left, form right. */
  cover?: boolean;
  coverTitle?: string;
  coverSubtitle?: string;
};

const COVER_HIGHLIGHTS = [
  {
    icon: EyeOff,
    title: "Coordonnées protégées",
    body: "E-mail et téléphone jamais exposés sans accord.",
  },
  {
    icon: ShieldCheck,
    title: "Échanges sécurisés",
    body: "Le contact passe par la messagerie AFRIKVITAE.",
  },
  {
    icon: Scale,
    title: "Pertinence avant paiement",
    body: "Le matching ne dépend pas de l’abonnement.",
  },
] as const;

export function AuthShell({
  children,
  backHref = "/",
  onBack,
  stepLabel,
  stepCurrent,
  stepTotal = 2,
  footer,
  className,
  cover = true,
  coverTitle = "Les expertises africaines à portée de main",
  coverSubtitle = "Créez votre compte pour connecter talents et recruteurs, en toute confiance.",
}: AuthShellProps) {
  const showProgress = typeof stepCurrent === "number" && stepCurrent > 0 && stepTotal > 0;

  const backControl = onBack ? (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="border-outline-variant bg-surface-container-lowest rounded-full shadow-sm"
      aria-label="Retour"
      onClick={onBack}
    >
      <ArrowLeft className="size-5" />
    </Button>
  ) : (
    <Button
      asChild
      variant="outline"
      size="icon"
      className="border-outline-variant bg-surface-container-lowest rounded-full shadow-sm"
    >
      <Link href={backHref} aria-label="Retour">
        <ArrowLeft className="size-5" />
      </Link>
    </Button>
  );

  const progressBlock =
    showProgress || stepLabel ? (
      <div className="flex flex-col gap-2">
        {stepLabel ? (
          <p className="text-primary text-center text-xs font-semibold tracking-wide sm:text-sm lg:text-left">
            {stepLabel}
          </p>
        ) : null}
        {showProgress ? (
          <div
            className="flex gap-1.5"
            role="progressbar"
            aria-valuenow={stepCurrent}
            aria-valuemin={1}
            aria-valuemax={stepTotal}
            aria-label={`Étape ${stepCurrent} sur ${stepTotal}`}
          >
            {Array.from({ length: stepTotal }, (_, index) => {
              const active = index < (stepCurrent ?? 0);
              return (
                <span
                  key={index}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors duration-[var(--animate-duration-state)]",
                    active ? "bg-primary" : "bg-outline-variant/70",
                  )}
                />
              );
            })}
          </div>
        ) : null}
      </div>
    ) : null;

  return (
    <div
      className={cn(
        "bg-background relative flex min-h-full flex-1 flex-col",
        cover && "lg:min-h-dvh lg:flex-row",
        className,
      )}
    >
      {/* Cover brand panel — laptop+ */}
      {cover ? (
        <aside className="relative hidden overflow-hidden lg:flex lg:w-[44%] lg:max-w-xl lg:shrink-0 lg:flex-col lg:justify-between lg:px-10 lg:py-10 xl:w-[46%] xl:px-12">
          <div aria-hidden className="bg-primary absolute inset-0" />
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklab,var(--color-primary-container)_70%,transparent),transparent_55%),radial-gradient(ellipse_at_bottom_left,color-mix(in_oklab,var(--color-secondary-container)_35%,transparent),transparent_50%)]"
          />
          <div
            aria-hidden
            className="bg-on-primary/10 absolute -right-16 -bottom-20 size-72 rounded-full blur-2xl"
          />

          <div className="relative z-10">
            <Logo variant="horizontal" tone="dark" className="h-9 w-auto max-w-[13rem]" priority />
          </div>

          <div className="relative z-10 flex flex-col gap-8 py-12">
            <div className="flex flex-col gap-4">
              <p className="font-heading text-on-primary/80 text-xs font-semibold tracking-[0.16em] uppercase">
                AFRIKVITAE
              </p>
              <h2 className="font-heading text-on-primary max-w-md text-3xl leading-tight font-bold tracking-tight xl:text-4xl">
                {coverTitle}
              </h2>
              <p className="text-on-primary/85 max-w-sm text-base leading-relaxed">
                {coverSubtitle}
              </p>
            </div>

            <ul className="flex max-w-sm flex-col gap-4">
              {COVER_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex gap-3">
                    <span className="bg-on-primary/15 text-on-primary mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-on-primary text-sm font-semibold">{item.title}</p>
                      <p className="text-on-primary/75 mt-0.5 text-sm leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="text-on-primary/60 relative z-10 text-xs">Cameroun &amp; International</p>
        </aside>
      ) : null}

      {/* Form column */}
      <div
        className={cn(
          "relative flex min-h-full flex-1 flex-col",
          cover && "lg:min-h-dvh lg:overflow-y-auto",
        )}
      >
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0",
            "bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-primary-container)_12%,transparent),transparent_55%),radial-gradient(ellipse_at_bottom_left,color-mix(in_oklab,var(--color-secondary-container)_16%,transparent),transparent_50%)]",
            cover && "lg:bg-surface-container-low/40 lg:bg-none",
          )}
        />

        <div className="relative mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col px-4 py-4 sm:px-6 sm:py-6 lg:max-w-xl lg:px-10 lg:py-8 xl:px-14">
          <header className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              {backControl}
              <Logo
                variant="horizontal"
                className={cn(
                  "h-8 w-auto max-w-[11rem]",
                  cover && "lg:pointer-events-none lg:invisible",
                )}
                priority
              />
              <div className="size-10 shrink-0" aria-hidden="true" />
            </div>
            {progressBlock}
          </header>

          <main className="my-auto flex flex-col py-6 sm:py-8 lg:py-10">
            <div className="bg-surface-container-lowest ring-outline-variant/40 rounded-2xl p-5 shadow-sm ring-1 sm:p-7 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0">
              {children}
            </div>
          </main>

          {footer ? (
            <footer className="pt-1 pb-2 lg:pb-4">{footer}</footer>
          ) : (
            <div className="pb-2 lg:pb-4" />
          )}
        </div>
      </div>
    </div>
  );
}
