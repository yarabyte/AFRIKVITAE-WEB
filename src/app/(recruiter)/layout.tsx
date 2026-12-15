import { Suspense } from "react";

import { RecruiterLayout } from "@/components/layouts/recruiter-layout";
import { requireSpaceViewer } from "@/server/auth/require-space";

export const metadata = {
  robots: { index: false, follow: false },
};

export const instant = false;

async function RecruiterGuard({ children }: { children: React.ReactNode }) {
  await requireSpaceViewer(["RECRUITER"]);
  return <RecruiterLayout>{children}</RecruiterLayout>;
}

export default function RecruiterGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="text-on-surface-variant flex min-h-full flex-1 items-center justify-center p-6">
          Chargement…
        </div>
      }
    >
      <RecruiterGuard>{children}</RecruiterGuard>
    </Suspense>
  );
}
