import { LoadingBlock } from "@/components/ui/LoadingBlock";

export default function VendorLoading() {
  return (
    <div className="space-y-8" role="status" aria-live="polite">
      <div className="space-y-3">
        <span className="sr-only">Loading vendor workspace</span>
        <div className="h-9 w-64 animate-pulse rounded-xl bg-surface-sunken" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-full bg-surface-sunken" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="rounded-panel border border-surface-border bg-surface-raised p-5"
          >
            <LoadingBlock lines={2} />
          </div>
        ))}
      </div>
      <LoadingBlock lines={5} />
    </div>
  );
}
