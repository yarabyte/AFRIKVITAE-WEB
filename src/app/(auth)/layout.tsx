export const metadata = {
  robots: { index: false, follow: false },
};

export const instant = false;

export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return <div className="bg-background flex min-h-full flex-1 flex-col">{children}</div>;
}
