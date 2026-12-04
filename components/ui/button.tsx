import * as React from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#f8fafc] text-[#020817] border border-[#f8fafc] hover:bg-[#e2e8f0] disabled:bg-[#111a29] disabled:text-[#64748b] disabled:border-[#1e293b]",
  secondary:
    "bg-[#111a29] text-[#f8fafc] border border-[#1e293b] hover:border-[#2d3b55] hover:bg-[#192438] disabled:opacity-50",
  ghost:
    "bg-transparent text-[#94a3b8] border border-transparent hover:text-[#f8fafc] hover:bg-[#111a29] disabled:opacity-50",
  danger:
    "bg-[#111a29] text-[#fca5a5] border border-[#7f1d1d] hover:bg-[#450a0a]/40 disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[14px] leading-5 rounded-[6px]",
  md: "h-10 px-4 text-[14px] leading-5 rounded-[6px]",
  lg: "h-11 px-6 text-[16px] leading-6 rounded-[6px]",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = "primary", size = "md", type = "button", ...props },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
