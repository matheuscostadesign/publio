import * as React from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "default" | "highlight" | "warning" | "muted";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "border-[#1e293b] bg-[#111a29] text-[#94a3b8]",
  highlight: "border-[#aa60ee]/45 bg-[#aa60ee]/15 text-[#e0cbf8]",
  warning: "border-[#78350f] bg-[#451a03]/40 text-[#fde68a]",
  muted: "border-[#121b2c] bg-[#091122] text-[#64748b]",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium leading-4 transition-colors duration-150",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
