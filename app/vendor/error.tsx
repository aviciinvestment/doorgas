"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function VendorError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card title="Something went wrong">
      <p className="text-sm leading-6 text-ink-600">
        We could not load this vendor page. Try again, or sign out and back in if the problem continues.
      </p>
      {error.digest ? (
        <p className="mt-3 text-xs text-ink-500">Reference: {error.digest}</p>
      ) : null}
      <div className="mt-6">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
      </div>
    </Card>
  );
}
