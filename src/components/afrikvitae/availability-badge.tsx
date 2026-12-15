import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = {
  IMMEDIATE: "Disponible immédiatement",
  NOTICE: "Sous préavis",
  UNAVAILABLE: "Indisponible",
  TO_DEFINE: "À définir",
};

type AvailabilityBadgeProps = {
  availability: "IMMEDIATE" | "NOTICE" | "UNAVAILABLE" | "TO_DEFINE" | string;
  className?: string;
};

export function AvailabilityBadge({ availability, className }: AvailabilityBadgeProps) {
  const label = LABELS[availability] ?? availability;
  const immediate = availability === "IMMEDIATE";
  const notice = availability === "NOTICE";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        immediate && "bg-tertiary-container text-on-tertiary-container",
        notice && "bg-secondary-container text-on-secondary-container",
        !immediate && !notice && "bg-surface-container-high text-on-surface-variant",
        className,
      )}
    >
      {label}
    </span>
  );
}
