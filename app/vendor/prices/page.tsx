import {
  formatDateTime,
  getVendorProfile,
  requireVendorUser,
} from "@/app/vendor/_lib";
import { VendorProfileNotice } from "@/components/vendor/VendorProfileNotice";
import { PriceForm } from "@/components/vendor/PriceForm";
import { toggleVendorPriceAction } from "@/app/actions/vendor-prices";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatNaira } from "@/lib/money";

export default async function VendorPricesPage() {
  const user = await requireVendorUser();
  if (!user.vendorProfileId) return null;

  const profile = await getVendorProfile(user.id);
  if (!profile) return <VendorProfileNotice />;

  const currentPrice = profile.pricePerKg ?? profile.prices[0]?.pricePerKg ?? null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
          Pricing
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Price management</h1>
        <p className="mt-2 text-sm text-ink-600">
          Set the price customers see per kilogram. Previous prices remain in your history.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card title="Current price">
          <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-surface-base p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">
                Per kilogram
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-ink-950">
                {currentPrice ? formatNaira(currentPrice) : "Not set"}
              </p>
            </div>
            <Badge tone={profile.active ? "success" : "warning"} dot>
              {profile.active ? "Accepting orders" : "Orders paused"}
            </Badge>
          </div>

          <div className="mt-6 border-t border-surface-border pt-6">
            <h2 className="text-sm font-semibold text-ink-900">Set a new price</h2>
            <p className="mt-1 text-xs leading-5 text-ink-500">
              The new price takes effect immediately and replaces your current listed price.
            </p>
            <div className="mt-5">
              <PriceForm currentPrice={currentPrice?.toString()} />
            </div>
          </div>
        </Card>

        <Card title="Price history" description="Most recent changes first.">
          {profile.prices.length === 0 ? (
            <EmptyState
              title="No price history yet"
              description="Once you set a price, every change will be recorded here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="border-b border-surface-border text-xs uppercase tracking-[0.1em] text-ink-500">
                  <tr>
                    <th scope="col" className="py-3 font-semibold">
                      Price per kg
                    </th>
                    <th scope="col" className="py-3 font-semibold">
                      Effective from
                    </th>
                    <th scope="col" className="py-3 font-semibold">
                      Visibility
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border/70">
                  {profile.prices.map((price, index) => (
                    <tr key={price.id} className="text-ink-700">
                      <td className="py-4 font-semibold tabular-nums">
                        {formatNaira(price.pricePerKg)}
                        {index === 0 ? (
                          <span className="ml-2 align-middle text-xs font-medium text-brand-700">
                            Latest
                          </span>
                        ) : null}
                      </td>
                      <td className="py-4 text-xs text-ink-500">
                        {formatDateTime(price.effectiveAt)}
                      </td>
                      <td className="py-4">
                        <form action={toggleVendorPriceAction} className="flex items-center gap-2">
                          <input type="hidden" name="priceId" value={price.id} />
                          <input type="hidden" name="active" value={price.active ? "false" : "true"} />
                          <Badge tone={price.active ? "success" : "warning"}>{price.active ? "Visible" : "Hidden"}</Badge>
                          <Button type="submit" size="sm" variant="secondary">{price.active ? "Hide" : "Show"}</Button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
