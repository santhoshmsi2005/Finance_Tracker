import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "coral" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#6366F1] text-white hover:bg-[#5558E6] shadow-sm focus-visible:ring-[#6366F1]",
      coral:
        "bg-[#F47C6A] text-white hover:bg-[#E76855] shadow-sm focus-visible:ring-[#F47C6A]",
      secondary:
        "bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15",
      outline:
        "border border-[var(--border-subtle)] bg-transparent text-[var(--text-primary)] hover:bg-slate-100/70 dark:hover:bg-white/5",
      ghost:
        "bg-transparent text-[var(--text-secondary)] hover:bg-slate-100/70 hover:text-[var(--text-primary)] dark:hover:bg-white/5",
      danger:
        "bg-[#EF4444] text-white hover:bg-[#DC2626] shadow-sm focus-visible:ring-[#EF4444]",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-lg",
      md: "h-10 px-4 text-sm rounded-xl",
      lg: "h-11 px-5 text-sm rounded-xl",
      icon: "h-9 w-9 rounded-xl p-0",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
