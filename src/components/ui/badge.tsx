import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-primary text-on-primary [a&]:hover:bg-primary/90",
        secondary:
          "bg-secondary-container text-on-secondary-container [a&]:hover:bg-secondary-container/90",
        outline: "border-outline text-on-surface [a&]:hover:bg-surface-container",
        destructive:
          "bg-destructive text-on-error [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20",
        domain:
          "border-outline-variant bg-surface-container font-mono text-on-surface tabular-nums",
        available: "bg-tertiary-container text-on-tertiary-container",
        notice: "bg-secondary-container text-on-secondary-container",
        verified: "bg-tertiary text-on-tertiary",
        premium: "bg-secondary-container text-on-secondary-container",
        confidential: "border border-outline-variant bg-transparent text-muted-foreground",
        pending: "border border-outline-variant bg-surface-container text-on-surface-variant",
        reviewing: "bg-primary-container text-on-primary-container",
        shortlisted: "bg-secondary-container text-on-secondary-container",
        rejected: "bg-error-container text-on-error-container",
        hired: "bg-tertiary-container text-on-tertiary-container",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
