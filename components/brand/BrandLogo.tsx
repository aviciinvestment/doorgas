type BrandLogoProps = {
  className?: string;
  inverse?: boolean;
};

export function BrandLogo({ className = "", inverse = false }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className={
          inverse
            ? "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10"
            : "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-800 shadow-soft"
        }
      >
        <svg aria-hidden="true" viewBox="0 0 32 32" className="h-6 w-6" fill="none">
          <path
            d="M16 2.5C13.1 6.6 7 13.7 7 19a9 9 0 0 0 18 0c0-5.3-6.1-12.4-9-16.5Z"
            fill="rgb(var(--accent-400))"
          />
          <path
            d="M16 11.5c2.7 3 4.4 5.1 4.4 7.3a4.4 4.4 0 0 1-8.8 0c0-2.2 1.7-4.3 4.4-7.3Z"
            fill="white"
          />
        </svg>
      </span>
      <span
        className={`font-display text-xl font-bold tracking-tight ${
          inverse ? "text-white" : "text-ink-950"
        }`}
      >
        Door<span className={inverse ? "text-accent-300" : "text-accent-700"}>Gas</span>
      </span>
    </span>
  );
}

export default BrandLogo;
