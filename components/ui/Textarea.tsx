import type { TextareaHTMLAttributes } from "react";

export interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {
  id: string;
  label: string;
  error?: string;
  helperText?: string;
  wrapperClassName?: string;
}

export function Textarea({
  id,
  label,
  error,
  helperText,
  className = "",
  wrapperClassName = "",
  rows = 4,
  required,
  ...textareaProps
}: TextareaProps) {
  const describedBy =
    [helperText ? `${id}-helper` : null, error ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div
      className={["space-y-2", wrapperClassName].filter(Boolean).join(" ")}
    >
      <label htmlFor={id} className="block text-sm font-semibold text-ink-800">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-danger">
            *
          </span>
        ) : null}
      </label>
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={[
          "block w-full resize-y rounded-xl border bg-white px-4 py-3 text-sm leading-6 text-ink-900 shadow-sm outline-none transition-colors placeholder:text-ink-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-white disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-500",
          error
            ? "border-danger focus:border-danger focus:ring-danger-dark"
            : "border-surface-border hover:border-brand-300 focus:border-brand-600 focus:ring-accent-600",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...textareaProps}
      />
      {helperText ? (
        <p id={`${id}-helper`} className="text-xs leading-5 text-ink-500">
          {helperText}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium leading-5 text-danger-dark"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default Textarea;
