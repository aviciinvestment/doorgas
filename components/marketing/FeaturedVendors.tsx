import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusBadge } from "@/components/ui/StatusBadge";

export interface FeaturedVendor {
  id: string;
  businessName: string;
  location: string;
  pricePerKg: string | number | null;
  verified: boolean;
}

export interface FeaturedVendorsProps {
  vendors: FeaturedVendor[];
  className?: string;
}

function formatPricePerKg(value: string | number | null) {
  if (value === null) return "Price on request";

  if (typeof value === "number") {
    return `₦${new Intl.NumberFormat("en-NG", {
      maximumFractionDigits: 0,
    }).format(value)} / kg`;
  }

  const trimmed = value.trim();
  if (!trimmed) return "Price on request";
  if (/\/\s*kg$/i.test(trimmed)) return trimmed;

  return trimmed.startsWith("₦") ? `${trimmed} / kg` : `₦${trimmed} / kg`;
}

export function FeaturedVendors({ vendors, className = "" }: FeaturedVendorsProps) {
  return (
    <section
      id="vendors"
      className={[
        "scroll-mt-24 border-y border-surface-border bg-surface-raised py-20 sm:py-24",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="dg-container">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Discover"
            title="Verified vendors near you"
            description="Compare clear per-kilogram prices and follow the businesses you trust before you order."
          />
          <Button href="/register/customer" variant="secondary" size="sm">
            Browse all vendors
          </Button>
        </div>

        <div className="mt-10">
          {vendors.length === 0 ? (
            <EmptyState
              title="Verified vendors are being onboarded"
              description="We are building our network in Onitsha. Create a customer account to be notified when approved businesses become available."
              action={
                <Button href="/register/customer" size="sm">
                  Get early access
                </Button>
              }
            />
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {vendors.map((vendor) => (
                <li key={vendor.id} className="h-full">
                  <Card
                    className="flex h-full flex-col"
                    bodyClassName="flex flex-1 flex-col"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <StatusBadge
                        status={
                          vendor.verified ? "Verified" : "Verification pending"
                        }
                      />
                      <Badge tone="neutral">Gas business</Badge>
                    </div>

                    <h3 className="mt-5 text-xl font-semibold tracking-tight text-ink-950">
                      {vendor.businessName}
                    </h3>
                    <p className="mt-2 flex items-start gap-2 text-sm text-ink-500">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                      >
                        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                        <circle cx="12" cy="10" r="2.5" />
                      </svg>
                      {vendor.location}
                    </p>

                    <div className="mt-6 rounded-xl bg-surface-sunken px-4 py-3.5">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">
                        Price per kg
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-brand-800">
                        {formatPricePerKg(vendor.pricePerKg)}
                      </p>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                      <Button
                        href={`/customer/vendors/${vendor.id}`}
                        variant="secondary"
                        size="sm"
                      >
                        View business
                      </Button>
                      <span className="text-xs font-medium text-ink-500">
                        {vendor.verified
                          ? "Approved for orders"
                          : "Not yet open for orders"}
                      </span>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export default FeaturedVendors;
