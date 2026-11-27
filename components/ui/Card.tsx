import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title?: ReactNode;
  description?: ReactNode;
  headerAction?: ReactNode;
  bodyClassName?: string;
  children?: ReactNode;
}

export function Card({
  title,
  description,
  headerAction,
  bodyClassName = "",
  className = "",
  children,
  ...divProps
}: CardProps) {
  const hasHeader = title != null || description != null || headerAction != null;

  return (
    <div
      className={[
        "rounded-panel border border-surface-border bg-surface-raised shadow-card",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...divProps}
    >
      {hasHeader ? (
        <div className="flex items-start justify-between gap-4 border-b border-surface-border/70 px-5 py-4 sm:px-6">
          <div className="space-y-1">
            {title != null ? (
              <h3 className="text-lg font-semibold tracking-tight text-ink-900">
                {title}
              </h3>
            ) : null}
            {description != null ? (
              <p className="text-sm leading-6 text-ink-500">{description}</p>
            ) : null}
          </div>
          {headerAction != null ? (
            <div className="shrink-0">{headerAction}</div>
          ) : null}
        </div>
      ) : null}
      <div
        className={["px-5 py-5 sm:px-6 sm:py-6", bodyClassName]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </div>
    </div>
  );
}

export default Card;
