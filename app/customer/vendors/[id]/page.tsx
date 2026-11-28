import { notFound } from "next/navigation";
import { OrderForm } from "@/components/customer/OrderForm";
import { FollowForm } from "@/components/customer/FollowForm";
import { requireCustomer } from "@/components/customer/guard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

function frontageSource(value: string | null) {
  if (!value) return "/vendor-frontage.svg";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    return "/vendor-frontage.svg";
  }
  return "/vendor-frontage.svg";
}

export default async function CustomerVendorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireCustomer();

  const vendor = await prisma.vendorProfile.findFirst({
    where: { id, status: "APPROVED", active: true },
    select: {
      id: true,
      userId: true,
      businessName: true,
      description: true,
      frontageImageUrl: true,
      phone: true,
      openingHours: true,
      serviceAreas: true,
      location: true,
      pricePerKg: true,
    },
  });

  if (!vendor) notFound();

  const [currentPriceRecord, follow, addresses] = await Promise.all([
    prisma.vendorPrice.findFirst({
      where: { vendorId: vendor.id, effectiveAt: { lte: new Date() } },
      orderBy: [{ effectiveAt: "desc" }, { createdAt: "desc" }],
      select: { pricePerKg: true },
    }),
    prisma.follow.findUnique({
      where: {
        customerId_vendorId: { customerId: user.id, vendorId: vendor.userId },
      },
      select: { id: true },
    }),
    prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      select: { id: true, label: true, line1: true, city: true, state: true },
    }),
  ]);

  const currentPrice = currentPriceRecord?.pricePerKg ?? vendor.pricePerKg;
  const priceLabel = currentPrice ? `${formatNaira(currentPrice)} / kg` : "Price on request";

  return (
    <div className="space-y-8">
      <Button href="/customer/vendors" variant="ghost" size="sm">
        ← Back to vendors
      </Button>

      <div
        role="img"
        aria-label={`${vendor.businessName} shop frontage`}
        className="h-56 w-full rounded-panel border border-surface-border bg-cover bg-center shadow-sm sm:h-72"
        style={{
          backgroundImage: `url("${encodeURI(frontageSource(vendor.frontageImageUrl)).replace(/"/g, "%22")}")`,
        }}
      />

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status="Verified" />
          <Badge tone="success">Approved for orders</Badge>
          <Badge tone="neutral">Active</Badge>
        </div>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
              {vendor.businessName}
            </h1>
            <p className="text-sm text-ink-500">{vendor.location}</p>
          </div>
          <FollowForm vendorId={vendor.id} following={Boolean(follow)} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="space-y-6">
          <Card title="Business details">
            <dl className="space-y-5 text-sm">
              <div>
                <dt className="font-semibold text-ink-800">Description</dt>
                <dd className="mt-1 leading-6 text-ink-600">
                  {vendor.description?.trim() || "This vendor has not added a description yet."}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-800">Location</dt>
                <dd className="mt-1 leading-6 text-ink-600">{vendor.location}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-800">Phone</dt>
                <dd className="mt-1 leading-6 text-ink-600">
                  {vendor.phone?.trim() || "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-800">Opening hours</dt>
                <dd className="mt-1 leading-6 text-ink-600">
                  {vendor.openingHours?.trim() || "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-800">Service areas</dt>
                <dd className="mt-1 leading-6 text-ink-600">
                  {vendor.serviceAreas?.trim() || vendor.location}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-800">Current price</dt>
                <dd className="mt-1 text-lg font-bold tabular-nums text-brand-800">
                  {priceLabel}
                </dd>
              </div>
            </dl>
          </Card>
        </div>

        <Card title="Order cooking gas" description="Prices and totals are confirmed on the server.">
          {currentPrice && addresses.length > 0 ? (
            <OrderForm
              vendorId={vendor.id}
              priceLabel={formatNaira(currentPrice)}
              addresses={addresses}
            />
          ) : (
            <EmptyState
              title={currentPrice ? "Add a delivery address first" : "Pricing is unavailable"}
              description={
                currentPrice
                  ? "Save a delivery address to order from this vendor."
                  : "This vendor has no current active price. Please check back later."
              }
              action={
                currentPrice ? (
                  <Button href="/customer/addresses" size="sm">
                    Manage addresses
                  </Button>
                ) : undefined
              }
            />
          )}
        </Card>
      </div>
    </div>
  );
}
