export interface LoadingBlockProps {
  label?: string;
  lines?: number;
  className?: string;
}

const lineWidths = ["w-11/12", "w-4/5", "w-2/3", "w-3/4"];

export function LoadingBlock({
  label = "Loading content",
  lines = 3,
  className = "",
}: LoadingBlockProps) {
  const count = Math.max(1, Math.min(lines, 8));

  return (
    <div
      role="status"
      aria-live="polite"
      className={["space-y-3", className].filter(Boolean).join(" ")}
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3">
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className={`h-3 animate-pulse rounded-full bg-surface-sunken ${
              lineWidths[index % lineWidths.length]
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default LoadingBlock;
