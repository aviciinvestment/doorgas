"use client";

import { Button } from "@/components/ui/Button";

export default function KycError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="min-h-screen bg-surface-sunken px-4 py-10 text-ink-900 sm:px-6 lg:py-16">
      <div className="mx-auto w-full max-w-2xl space-y-4 rounded-panel border border-surface-border bg-surface-raised p-6">
        <h1 className="text-2xl font-bold tracking-tight">KYC unavailable</h1>
        <p className="text-sm leading-6 text-ink-600">
          We could not load the verification form. Please try again.
        </p>
        <Button type="button" onClick={reset} variant="secondary">
          Try again
        </Button>
      </div>
    </main>
  );
}
