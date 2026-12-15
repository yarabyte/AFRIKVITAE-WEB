"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  Settings,
  Tags,
  UserRound,
  Users,
  Briefcase,
  Shield,
} from "lucide-react";

import { Logo } from "@/components/afrikvitae/logo";
import { SignOutButton } from "@/components/auth/sign-out-button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import type { UserRole } from "@/generated/prisma/client";

const ADMIN_NAV = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users },
  { href: "/admin/candidats", label: "Candidats", icon: UserRound },
  { href: "/admin/organisations", label: "Organisations", icon: Building2 },
  { href: "/admin/offres", label: "Offres", icon: Briefcase },
  { href: "/admin/moderation", label: "Modération", icon: ClipboardCheck },
  { href: "/admin/tarifs", label: "Tarifs", icon: Tags },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings },
  {
    href: "/admin/equipe",
    label: "Équipe",
    icon: Shield,
    roles: ["SUPER_ADMIN"] as UserRole[],
  },
] as const;

type AdminLayoutProps = {
  children: React.ReactNode;
  breadcrumb?: string;
  viewerRole?: UserRole | null;
};

export function AdminLayout({ children, breadcrumb, viewerRole }: AdminLayoutProps) {
  const pathname = usePathname();
  const nav = ADMIN_NAV.filter((item) => {
    if (!("roles" in item) || !item.roles) return true;
    return viewerRole !== null && viewerRole !== undefined && item.roles.includes(viewerRole);
  });
  const current =
    nav.find(
      (item) =>
        item.href === pathname || (item.href !== "/admin" && pathname.startsWith(item.href)),
    ) ?? nav[0];

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="border-sidebar-border border-b px-4 py-4">
          <Link href="/admin" className="inline-flex">
            <Logo variant="horizontal" className="h-8" />
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu className="gap-1 px-2 py-3">
            {nav.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/admin" && pathname.startsWith(item.href));
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={active}>
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="border-sidebar-border border-t p-2">
          <SignOutButton
            variant="ghost"
            showIcon
            buttonClassName="w-full justify-start text-on-surface-variant hover:text-on-surface"
          />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="border-outline-variant flex h-14 items-center gap-3 border-b px-4">
          <SidebarTrigger />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbPage>{breadcrumb ?? current?.label ?? "Admin"}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <SignOutButton
            variant="ghost"
            size="sm"
            showIcon
            className="ml-auto"
            buttonClassName="text-on-surface-variant hover:text-on-surface"
          />
        </header>
        <div className="flex-1 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
