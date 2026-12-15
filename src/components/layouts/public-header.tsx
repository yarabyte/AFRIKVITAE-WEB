"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BriefcaseBusiness, Building2, CircleDollarSign, Menu, Tag } from "lucide-react";

import { Logo } from "@/components/afrikvitae/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type NavLink = {
  href: string;
  label: string;
  icon: typeof Tag;
};

type PublicHeaderProps = {
  links: Array<{ href: string; label: string }>;
  signInLabel: string;
  signUpLabel: string;
  menuLabel?: string;
};

function linkIcon(href: string) {
  if (href.startsWith("/offres")) return BriefcaseBusiness;
  if (href.startsWith("/tarifs")) return CircleDollarSign;
  if (href.includes("RECRUITER") || href.includes("recruteur")) return Building2;
  return Tag;
}

function isActivePath(pathname: string, href: string) {
  const path = href.split("?")[0] ?? href;
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function PublicHeader({
  links,
  signInLabel,
  signUpLabel,
  menuLabel = "Menu",
}: PublicHeaderProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks: NavLink[] = links.map((link) => ({
    ...link,
    icon: linkIcon(link.href),
  }));

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,box-shadow,border-color] duration-[var(--animate-duration-state)]",
        scrolled
          ? "border-outline-variant/50 bg-surface/95 shadow-sm backdrop-blur-md"
          : "border-outline-variant/30 bg-surface/85 supports-[backdrop-filter]:bg-surface/75 backdrop-blur-md",
      )}
    >
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:px-6 lg:h-[4.25rem] lg:gap-6">
        <Link href="/" className="shrink-0 justify-self-start" aria-label="AFRIKVITAE — Accueil">
          <Logo
            variant="horizontal"
            priority
            className="h-8 w-auto max-w-[11rem] sm:h-9 sm:max-w-[13rem]"
          />
        </Link>

        <nav className="hidden justify-self-center md:flex" aria-label="Navigation principale">
          <ul className="bg-surface-container-low/80 ring-outline-variant/40 flex items-center gap-1 rounded-full p-1 ring-1">
            {navLinks.map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition-colors duration-[var(--animate-duration-state)]",
                      active
                        ? "bg-surface-container-lowest text-primary ring-outline-variant/50 shadow-sm ring-1"
                        : "text-on-surface-variant hover:bg-surface-container-lowest/70 hover:text-primary",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2 justify-self-end">
          <div className="hidden items-center gap-2 md:flex">
            <Button variant="ghost" asChild>
              <Link href="/connexion">{signInLabel}</Link>
            </Button>
            <Button asChild>
              <Link href="/inscription">{signUpLabel}</Link>
            </Button>
          </div>

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="border-outline-variant bg-surface-container-lowest rounded-full md:hidden"
                aria-label={menuLabel}
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="border-outline-variant/50 bg-surface flex w-[min(100%,20.5rem)] flex-col gap-0 p-0"
            >
              <SheetHeader className="border-outline-variant/50 border-b px-5 py-4 text-left">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <Logo variant="horizontal" className="h-8 w-auto max-w-[11rem]" />
              </SheetHeader>

              <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="Navigation mobile">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActivePath(pathname, link.href);
                  return (
                    <SheetClose asChild key={link.href}>
                      <Link
                        href={link.href}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors duration-[var(--animate-duration-state)]",
                          active
                            ? "bg-primary-container/12 text-primary"
                            : "text-on-surface hover:bg-surface-container",
                        )}
                        aria-current={active ? "page" : undefined}
                      >
                        <span
                          className={cn(
                            "flex size-9 items-center justify-center rounded-lg",
                            active
                              ? "bg-primary-container/15 text-primary"
                              : "bg-surface-container text-on-surface-variant",
                          )}
                        >
                          <Icon className="size-4" aria-hidden />
                        </span>
                        {link.label}
                      </Link>
                    </SheetClose>
                  );
                })}
              </nav>

              <div className="border-outline-variant/50 bg-surface-container-low/50 mt-auto flex flex-col gap-2 border-t px-4 py-4">
                <SheetClose asChild>
                  <Button variant="outline" className="h-11 w-full" asChild>
                    <Link href="/connexion">{signInLabel}</Link>
                  </Button>
                </SheetClose>
                <SheetClose asChild>
                  <Button className="h-11 w-full" asChild>
                    <Link href="/inscription">{signUpLabel}</Link>
                  </Button>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
