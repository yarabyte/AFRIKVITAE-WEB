"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export type SpaceNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type SpaceShellProps = {
  items: SpaceNavItem[];
  unreadCount?: number;
  children: React.ReactNode;
};

export function SpaceShell({ items, unreadCount = 0, children }: SpaceShellProps) {
  const pathname = usePathname();

  return (
    <div className="bg-background flex min-h-full flex-1">
      <aside className="border-outline-variant bg-surface-container-lowest sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r md:flex">
        <div className="border-outline-variant flex items-center justify-between gap-2 border-b px-4 py-4">
          <Avatar size="sm">
            <AvatarFallback className="bg-primary-container text-on-primary-container text-xs">
              AV
            </AvatarFallback>
          </Avatar>
          <Link
            href="#"
            className="text-on-surface-variant hover:bg-surface-container hover:text-on-surface relative rounded-md p-2"
            aria-label="Notifications"
          >
            <Bell className="size-5" />
            {unreadCount > 0 ? (
              <span className="bg-error text-on-error absolute top-1 right-1 flex size-4 items-center justify-center rounded-full font-mono text-[10px]">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Navigation principale">
          {items.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== items[0]?.href && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary-container text-on-primary-container"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
                )}
              >
                <Icon className="size-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-outline-variant mt-auto border-t p-2">
          <SignOutButton
            variant="ghost"
            showIcon
            buttonClassName="w-full justify-start text-on-surface-variant hover:text-on-surface"
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <header className="border-outline-variant flex items-center gap-2 border-b px-4 py-3 md:hidden">
          <Avatar size="sm">
            <AvatarFallback className="bg-primary-container text-on-primary-container text-xs">
              AV
            </AvatarFallback>
          </Avatar>
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="#"
              className="text-on-surface-variant relative rounded-md p-2"
              aria-label="Notifications"
            >
              <Bell className="size-5" />
              {unreadCount > 0 ? (
                <span className="bg-error text-on-error absolute top-1 right-1 flex size-4 items-center justify-center rounded-full font-mono text-[10px]">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </Link>
            <SignOutButton
              variant="ghost"
              size="sm"
              showIcon
              buttonClassName="text-on-surface-variant hover:text-on-surface"
            />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>

      <nav
        className="border-outline-variant bg-surface-container-lowest fixed inset-x-0 bottom-0 z-40 flex border-t md:hidden"
        aria-label="Navigation mobile"
      >
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== items[0]?.href && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium",
                active ? "text-primary" : "text-on-surface-variant",
              )}
            >
              <Icon className="size-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
