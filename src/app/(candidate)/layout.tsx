import { Suspense } from "react";

import { CandidateLayout } from "@/components/layouts/candidate-layout";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { prisma } from "@/server/db";

export const metadata = {
  robots: { index: false, follow: false },
};

/** Auth cookie / rôle : hors shell statique (Cache Components). */
export const instant = false;

async function CandidateGuard({ children }: { children: React.ReactNode }) {
  const viewer = await requireSpaceViewer(["CANDIDATE"]);
  const unreadCount = await prisma.notification.count({
    where: { userId: viewer.user.id, readAt: null },
  });
  return <CandidateLayout unreadCount={unreadCount}>{children}</CandidateLayout>;
}

export default function CandidateGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="text-on-surface-variant flex min-h-full flex-1 items-center justify-center p-6">
          Chargement…
        </div>
      }
    >
      <CandidateGuard>{children}</CandidateGuard>
    </Suspense>
  );
}
