import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function VendorProfileNotice() {
  return (
    <Card className="border-warning/30 bg-warning-light/40">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-warning-dark">
            Complete your vendor profile
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-700">
            We could not find a vendor profile for this account. Add your business details before
            managing orders, prices or verification.
          </p>
        </div>
        <Button href="/vendor/profile" size="sm">
          Complete profile
        </Button>
      </div>
    </Card>
  );
}
