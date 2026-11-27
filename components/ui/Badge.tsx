import type { HTMLAttributes, ReactNode } from "react";

export type BadgeTone =
  | "neutral"
  | "brand"
  | "accent"
  | "success"
  | "warning"
  | "danger";

export const badgeToneClasses: Record<BadgeTone, string> = {
  neutral:
    "bg-surface-sunken text-ink-700 ring-1 ring-inset ring-surface-border",
  brand: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200",
  accent: "bg-accent-100 text-accent-800 ring-1 ring-inset ring-accent-300",
  success:
    "bg-success-light text-success-dark ring-1 ring-inset ring-success/25",
  warning:
    "bg-warning-light text-warning-dark ring-1 ring-inset ring-warning/25",
  danger: "bg-danger-light text-danger-dark ring-1 ring-inset ring-danger/25",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
}

export function Badge({
  tone = "neutral",
  dot = false,
  className = "",
  children,
  ...spanProps
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-semibold",
        badgeToneClasses[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...spanProps}
    >
      {dot ? (
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      ) : null}
      {children}
    </span>
  );
}

export default Badge;
