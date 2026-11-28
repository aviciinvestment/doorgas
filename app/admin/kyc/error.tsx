"use client";

import { Button } from "@/components/ui/Button";

export default function AdminKycError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="space-y-4 rounded-panel border border-surface-border bg-surface-raised p-6">
      <h1 className="text-2xl font-bold tracking-tight text-ink-950">
        KYC review unavailable
      </h1>
      <p className="text-sm leading-6 text-ink-600">
        Submissions could not be loaded. Please try again.
      </p>
      <Button type="button" onClick={reset} variant="secondary">
        Try again
      </Button>
    </div>
  );
}
