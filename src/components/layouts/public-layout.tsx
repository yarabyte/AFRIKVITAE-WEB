import Link from "next/link";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { getTranslations } from "next-intl/server";
import { ArrowRight, BriefcaseBusiness, MapPin, UserRound } from "lucide-react";

import { Logo } from "@/components/afrikvitae/logo";
import { Button } from "@/components/ui/button";
import { PublicHeader } from "@/components/layouts/public-header";
import { cn } from "@/lib/utils";

type PublicLayoutProps = {
  children: React.ReactNode;
};

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

function FooterNavColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ href: string; label: string }>;
}) {
  return (
    <div>
      <p className="font-heading text-on-surface text-xs font-semibold tracking-[0.14em] uppercase">
        {title}
      </p>
      <ul className="mt-4 space-y-1">
        {links.map((link) => (
          <li key={`${link.href}-${link.label}`}>
            <Link
              href={link.href}
              className="group text-on-surface-variant hover:text-primary focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-md py-1.5 text-sm transition-[color,gap] duration-[var(--animate-duration-state)] hover:gap-2.5 focus-visible:ring-2 focus-visible:outline-none"
            >
              <span
                aria-hidden
                className="bg-primary h-px w-0 transition-[width] duration-[var(--animate-duration-state)] group-hover:w-3"
              />
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function PublicLayout({ children }: PublicLayoutProps) {
  const tNav = await getTranslations("Nav");
  const tFooter = await getTranslations("Footer");
  const year = await getCurrentYear();

  const navLinks = [
    { href: "/offres", label: tNav("offers") },
    { href: "/inscription?role=RECRUITER", label: tNav("recruiters") },
    { href: "/tarifs", label: tNav("pricing") },
  ];

  const exploreLinks = [
    { href: "/offres", label: tFooter("offers") },
    { href: "/tarifs", label: tFooter("pricing") },
    { href: "/inscription?role=CANDIDATE", label: tFooter("candidate") },
    { href: "/inscription?role=RECRUITER", label: tFooter("recruiter") },
  ];

  const legalLinks = [
    { href: "/mentions-legales", label: tFooter("legal") },
    { href: "/confidentialite", label: tFooter("privacy") },
    { href: "/cgu", label: tFooter("terms") },
  ];

  const accountLinks = [
    { href: "/connexion", label: tFooter("signIn") },
    { href: "/inscription", label: tFooter("signUp") },
  ];

  return (
    <div className="bg-background flex min-h-full flex-1 flex-col">
      <Suspense
        fallback={
          <header className="border-outline-variant/30 bg-surface/85 sticky top-0 z-40 h-16 border-b lg:h-[4.25rem]" />
        }
      >
        <PublicHeader
          links={navLinks}
          signInLabel={tNav("signIn")}
          signUpLabel={tNav("signUp")}
          menuLabel={tNav("menu")}
        />
      </Suspense>

      <div className="flex flex-1 flex-col">{children}</div>

      <footer className="border-outline-variant/40 bg-surface-container-low relative isolate mt-auto overflow-hidden border-t">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,color-mix(in_oklab,var(--color-primary)_12%,transparent),transparent_48%),radial-gradient(ellipse_at_top_right,color-mix(in_oklab,var(--color-secondary-container)_22%,transparent),transparent_42%)]"
        />
        <div
          aria-hidden
          className="via-primary/30 pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent"
        />

        <div className="relative mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-14">
          {/* Brand + CTAs */}
          <div className="bg-primary text-on-primary relative overflow-hidden rounded-2xl shadow-[0_12px_36px_color-mix(in_oklab,var(--color-primary)_22%,transparent)]">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklab,var(--color-secondary-container)_26%,transparent),transparent_42%),linear-gradient(135deg,color-mix(in_oklab,var(--color-primary-container)_50%,transparent),transparent_65%)]"
            />
            <div className="relative flex flex-col gap-6 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-7">
              <div className="max-w-lg">
                <Logo
                  variant="horizontal"
                  tone="dark"
                  className="h-8 w-auto max-w-[11rem] sm:h-9"
                />
                <p className="text-on-primary/85 mt-3 text-sm leading-relaxed sm:text-base">
                  {tFooter("tagline")}
                </p>
                <p className="text-on-primary/70 mt-2 inline-flex items-center gap-1.5 text-sm">
                  <MapPin className="size-3.5" aria-hidden />
                  {tFooter("location")}
                </p>
              </div>
              <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:min-w-[15rem]">
                <Button
                  asChild
                  className="bg-on-primary text-primary hover:bg-on-primary/90 w-full justify-between"
                >
                  <Link href="/inscription?role=CANDIDATE">
                    <span className="inline-flex items-center gap-2">
                      <UserRound className="size-4" aria-hidden />
                      {tFooter("ctaCandidate")}
                    </span>
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="border-on-primary/35 text-on-primary hover:bg-on-primary/10 hover:text-on-primary w-full justify-between bg-transparent"
                >
                  <Link href="/inscription?role=RECRUITER">
                    <span className="inline-flex items-center gap-2">
                      <BriefcaseBusiness className="size-4" aria-hidden />
                      {tFooter("ctaRecruiter")}
                    </span>
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Link columns */}
          <div className="border-outline-variant/40 mt-12 grid gap-10 border-b pb-12 sm:grid-cols-3 sm:gap-8 lg:mt-14 lg:pb-14">
            <FooterNavColumn title={tFooter("exploreTitle")} links={exploreLinks} />
            <FooterNavColumn title={tFooter("accountTitle")} links={accountLinks} />
            <FooterNavColumn title={tFooter("legalTitle")} links={legalLinks} />
          </div>

          {/* Bottom bar */}
          <div
            className={cn(
              "text-on-surface-variant flex flex-col gap-2 py-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:py-6",
            )}
          >
            <p className="text-on-surface/80 font-medium">
              © {year} AFRIKVITAE.{" "}
              <span className="text-on-surface-variant font-normal">{tFooter("rights")}</span>
            </p>
            <p>{tFooter("madeFor")}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
