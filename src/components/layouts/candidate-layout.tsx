"use client";

import { Briefcase, Home, MessageSquare, User } from "lucide-react";
import { useTranslations } from "next-intl";

import { SpaceShell, type SpaceIdentity } from "@/components/layouts/space-shell";

type CandidateLayoutProps = {
  children: React.ReactNode;
  unreadCount?: number;
  identity?: SpaceIdentity;
};

export function CandidateLayout({ children, unreadCount = 0, identity }: CandidateLayoutProps) {
  const t = useTranslations("Nav");

  const items = [
    { href: "/espace-candidat", label: t("home"), icon: Home },
    { href: "/espace-candidat/offres", label: t("offers"), icon: Briefcase },
    { href: "/espace-candidat/profil", label: t("profile"), icon: User },
    { href: "/espace-candidat/messages", label: t("messages"), icon: MessageSquare },
  ];

  return (
    <SpaceShell
      items={items}
      unreadCount={unreadCount}
      identity={identity}
      spaceLabel="Espace candidat"
    >
      {children}
    </SpaceShell>
  );
}
