import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminLayout } from "@/components/layouts/admin-layout";
import { requireSpaceViewer } from "@/server/auth/require-space";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Administration",
};

export const instant = false;

async function AdminGuard({ children }: { children: React.ReactNode }) {
  const viewer = await requireSpaceViewer(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
  return <AdminLayout viewerRole={viewer.role}>{children}</AdminLayout>;
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="text-on-surface-variant flex min-h-full flex-1 items-center justify-center p-6">
          Chargement…
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
