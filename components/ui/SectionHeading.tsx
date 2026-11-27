import type { HTMLAttributes, ReactNode } from "react";

export interface SectionHeadingProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  id?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  id,
  className = "",
  ...divProps
}: SectionHeadingProps) {
  return (
    <div
      className={[
        "space-y-4",
        align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...divProps}
    >
      {eyebrow ? (
        <p className="flex items-center text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          <span
            aria-hidden="true"
            className="mr-2 h-1.5 w-1.5 rounded-full bg-accent-500"
          />
          {eyebrow}
        </p>
      ) : null}
      <h2
        id={id}
        className="text-3xl font-bold leading-tight tracking-tight text-ink-950 sm:text-4xl lg:text-[2.75rem]"
      >
        {title}
      </h2>
      {description ? (
        <p className="text-base leading-7 text-ink-600 sm:text-lg">{description}</p>
      ) : null}
    </div>
  );
}

export default SectionHeading;
