"use client";

import { Briefcase, Heart, Search, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";

import { SpaceShell } from "@/components/layouts/space-shell";

type RecruiterLayoutProps = {
  children: React.ReactNode;
  unreadCount?: number;
};

export function RecruiterLayout({ children, unreadCount = 0 }: RecruiterLayoutProps) {
  const t = useTranslations("Nav");

  const items = [
    { href: "/espace-recruteur", label: t("search"), icon: Search },
    { href: "/espace-recruteur/offres", label: t("offers"), icon: Briefcase },
    { href: "/espace-recruteur/favoris", label: t("favorites"), icon: Heart },
    { href: "/espace-recruteur/compte", label: t("account"), icon: UserRound },
  ];

  return (
    <SpaceShell items={items} unreadCount={unreadCount} spaceLabel="Espace recruteur">
      {children}
    </SpaceShell>
  );
}
