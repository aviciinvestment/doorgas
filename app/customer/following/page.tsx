import { FollowForm } from "@/components/customer/FollowForm";
import { requireCustomer } from "@/components/customer/guard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

export default async function CustomerFollowingPage() {
  const user = await requireCustomer();

  const follows = await prisma.follow.findMany({
    where: {
      customerId: user.id,
      vendor: { vendorProfile: { status: "APPROVED", active: true } },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      vendor: {
        select: {
          vendorProfile: {
            select: {
              id: true,
              businessName: true,
              description: true,
              location: true,
              pricePerKg: true,
              prices: {
                orderBy: { effectiveAt: "desc" },
                take: 1,
                select: { pricePerKg: true },
              },
            },
          },
        },
      },
    },
  });

  const vendors = follows.flatMap((follow) => {
    if (!follow.vendor.vendorProfile) return [];
    return [{ followId: follow.id, ...follow.vendor.vendorProfile }];
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
            Your network
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
            Following
          </h1>
          <p className="max-w-2xl text-base leading-7 text-ink-600">
            Keep track of the approved vendors whose prices and availability you trust.
          </p>
        </div>
        <Button href="/customer/vendors" variant="secondary" size="sm">
          Find more vendors
        </Button>
      </header>

      {vendors.length === 0 ? (
        <EmptyState
          title="You are not following any vendors yet"
          description="Follow approved businesses to compare their prices and order faster next time."
          action={
            <Button href="/customer/vendors" size="sm">
              Browse vendors
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {vendors.map((vendor) => {
            const price = vendor.prices[0]?.pricePerKg ?? vendor.pricePerKg;

            return (
              <li key={vendor.followId}>
                <Card className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col">
                  <StatusBadge status="Verified" />
                  <h2 className="mt-4 text-lg font-semibold text-ink-950">
                    {vendor.businessName}
                  </h2>
                  <p className="mt-1 text-sm text-ink-500">{vendor.location}</p>
                  <p className="mt-3 flex-1 text-sm leading-6 text-ink-600">
                    {vendor.description?.trim() || "No description provided."}
                  </p>
                  <p className="mt-4 text-sm font-semibold tabular-nums text-brand-800">
                    {price ? `${formatNaira(price)} / kg` : "Price on request"}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button
                      href={`/customer/vendors/${vendor.id}`}
                      variant="secondary"
                      size="sm"
                    >
                      View business
                    </Button>
                    <FollowForm vendorId={vendor.id} following />
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
