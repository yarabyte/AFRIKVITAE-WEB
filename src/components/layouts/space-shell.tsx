"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Logo } from "@/components/afrikvitae/logo";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export type SpaceNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export type SpaceIdentity = {
  name: string;
  photoUrl?: string | null;
};

type SpaceShellProps = {
  items: SpaceNavItem[];
  unreadCount?: number;
  identity?: SpaceIdentity;
  spaceLabel?: string;
  children: React.ReactNode;
};

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "";
  return `${first}${second}`.toUpperCase() || "AV";
}

function isActivePath(pathname: string, href: string, homeHref: string | undefined): boolean {
  return pathname === href || (href !== homeHref && pathname.startsWith(href));
}

export function SpaceShell({
  items,
  unreadCount = 0,
  identity,
  spaceLabel,
  children,
}: SpaceShellProps) {
  const pathname = usePathname();
  const homeHref = items[0]?.href;
  const displayName = identity?.name?.trim() || "Mon espace";
  const initials = initialsFromName(displayName);

  const identityChip = (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar className="border-outline-variant size-9 border">
        {identity?.photoUrl ? <AvatarImage src={identity.photoUrl} alt="" /> : null}
        <AvatarFallback className="bg-primary-container text-on-primary-container text-xs font-semibold">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        {spaceLabel ? (
          <p className="text-on-surface-variant truncate text-[11px] font-medium tracking-wide uppercase">
            {spaceLabel}
          </p>
        ) : null}
        <p className="text-on-surface truncate text-sm font-semibold">{displayName}</p>
      </div>
    </div>
  );

  const notificationLink = (
    <Link
      href="#"
      className="text-on-surface-variant hover:bg-surface-container hover:text-on-surface relative inline-flex size-10 items-center justify-center rounded-full"
      aria-label={unreadCount > 0 ? `Notifications (${unreadCount} non lues)` : "Notifications"}
    >
      <Bell className="size-5" />
      {unreadCount > 0 ? (
        <span className="bg-error text-on-error absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full font-mono text-[10px]">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );

  return (
    <div className="bg-surface flex min-h-full flex-1">
      <aside className="border-outline-variant bg-surface-container-lowest sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r md:flex">
        <div className="border-outline-variant flex flex-col gap-4 border-b px-4 py-5">
          <Link href={homeHref ?? "/"} className="inline-flex" aria-label="AFRIKVITAE">
            <Logo />
          </Link>
          {identityChip}
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Navigation principale">
          {items.map((item) => {
            const active = isActivePath(pathname, item.href, homeHref);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
                )}
              >
                <Icon className="size-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-outline-variant mt-auto flex items-center justify-between gap-2 border-t p-3">
          {notificationLink}
          <SignOutButton
            variant="ghost"
            size="sm"
            showIcon
            buttonClassName="text-on-surface-variant hover:text-on-surface"
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <header className="border-outline-variant bg-surface-container-lowest/90 sticky top-0 z-30 flex items-center gap-3 border-b px-4 py-3 backdrop-blur md:hidden">
          <Link href={homeHref ?? "/"} aria-label="AFRIKVITAE">
            <Logo variant="icon" />
          </Link>
          <div className="min-w-0 flex-1">{identityChip}</div>
          {notificationLink}
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-5 md:px-8 md:py-8">
          {children}
        </main>
      </div>

      <nav
        className="border-outline-variant bg-surface-container-lowest/95 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur md:hidden"
        aria-label="Navigation mobile"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {items.map((item) => {
            const active = isActivePath(pathname, item.href, homeHref);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold",
                  active ? "text-primary" : "text-on-surface-variant",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full",
                    active && "bg-primary/10",
                  )}
                >
                  <Icon className="size-5" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
