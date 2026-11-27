import Link from "next/link";
import { Badge } from "@/components/ui/Badge";

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterTabsProps {
  basePath: string;
  options: FilterOption[];
  active: string;
  counts?: Record<string, number>;
}

export function FilterTabs({ basePath, options, active, counts }: FilterTabsProps) {
  return (
    <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.value === active;
        const href = option.value
          ? `${basePath}?status=${encodeURIComponent(option.value)}`
          : basePath;
        const count = counts?.[option.value];

        return (
          <Link
            key={option.value}
            href={href}
            aria-current={selected ? "page" : undefined}
            className={[
              "inline-flex items-center gap-2 rounded-pill border px-3 py-1.5 text-sm font-semibold transition-colors dg-focus-ring",
              selected
                ? "border-brand-700 bg-brand-800 text-white"
                : "border-surface-border bg-surface-raised text-ink-600 hover:border-brand-300 hover:text-brand-800",
            ].join(" ")}
          >
            {option.label}
            {count !== undefined ? (
              <Badge tone={selected ? "brand" : "neutral"}>{count}</Badge>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export default FilterTabs;
