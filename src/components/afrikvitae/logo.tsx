import Image from "next/image";

import { cn } from "@/lib/utils";

type LogoProps = {
  variant?: "horizontal" | "icon";
  tone?: "auto" | "light" | "dark";
  className?: string;
  priority?: boolean;
};

/**
 * Logo AFRIKVITAE — PNG horizontal officiel + déclinaison icône.
 */
export function Logo({ variant = "horizontal", tone = "auto", className, priority }: LogoProps) {
  const isIcon = variant === "icon";
  const size = isIcon
    ? { width: 40, height: 40, className: "size-10" }
    : { width: 219, height: 60, className: "h-9 w-auto sm:h-10" };

  return (
    <span
      className={cn(
        "inline-flex items-center",
        tone === "dark" && "brightness-0 invert",
        tone === "light" && "brightness-100",
        className,
      )}
    >
      <Image
        src={isIcon ? "/brand/logo-icon.png" : "/brand/logo-horizontal.png"}
        alt="AFRIKVITAE"
        width={size.width}
        height={size.height}
        className={cn(size.className, "object-contain object-left")}
        priority={priority}
      />
    </span>
  );
}
