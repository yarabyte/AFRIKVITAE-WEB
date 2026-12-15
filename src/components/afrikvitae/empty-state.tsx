import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "bg-surface-container-low flex flex-col items-center justify-center gap-3 rounded-lg px-6 py-12 text-center",
        className,
      )}
    >
      <h3 className="font-heading text-on-surface text-base font-semibold">{title}</h3>
      {description ? (
        <p className="text-on-surface-variant max-w-sm text-sm">{description}</p>
      ) : null}
      {action}
    </div>
  );
}
