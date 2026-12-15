import { PublicLayout } from "@/components/layouts/public-layout";

/** Opt-out Cache Components validation (migration incrémentale). */
export const instant = false;

export default function PublicGroupLayout({ children }: { children: React.ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>;
}
