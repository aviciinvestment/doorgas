import type { InputHTMLAttributes } from "react";

export interface FileFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> {
  id: string;
  label: string;
  error?: string;
  helperText?: string;
}

export function FileField({
  id,
  label,
  error,
  helperText,
  className = "",
  ...inputProps
}: FileFieldProps) {
  const describedBy =
    [helperText ? `${id}-helper` : null, error ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-ink-800">
        {label}
        {inputProps.required ? (
          <span aria-hidden="true" className="ml-1 text-danger">
            *
          </span>
        ) : null}
      </label>
      <input
        id={id}
        type="file"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={[
          "block w-full cursor-pointer rounded-xl border border-dashed border-surface-border bg-white px-3 py-3 text-sm text-ink-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-800 hover:border-brand-300 dg-focus-ring",
          error ? "border-danger" : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...inputProps}
      />
      {helperText ? (
        <p id={`${id}-helper`} className="text-xs leading-5 text-ink-500">
          {helperText}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger-dark">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default FileField;
