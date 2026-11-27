import { LoadingBlock } from "@/components/ui/LoadingBlock";

export default function Loading() {
  return (
    <div className="dg-container space-y-12 py-16 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="space-y-6">
          <div
            aria-hidden="true"
            className="h-5 w-40 animate-pulse rounded-full bg-brand-100"
          />
          <div
            aria-hidden="true"
            className="h-12 w-full max-w-lg animate-pulse rounded-xl bg-surface-sunken"
          />
          <LoadingBlock label="Loading DoorGas page" lines={4} />
          <div aria-hidden="true" className="flex gap-3 pt-2">
            <div className="h-12 w-36 animate-pulse rounded-xl bg-surface-sunken" />
            <div className="h-12 w-32 animate-pulse rounded-xl bg-surface-sunken" />
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-72 animate-pulse rounded-panel border border-surface-border bg-surface-sunken"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            aria-hidden="true"
            className="h-40 animate-pulse rounded-panel border border-surface-border bg-surface-sunken"
          />
        ))}
      </div>
    </div>
  );
}
