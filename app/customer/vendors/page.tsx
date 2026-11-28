import { Prisma } from "@prisma/client";
import { FollowForm } from "@/components/customer/FollowForm";
import { NearestVendorFinder } from "@/components/customer/NearestVendorFinder";
import { requireCustomer } from "@/components/customer/guard";
import { VendorSearchForm } from "@/components/customer/VendorSearchForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

type SearchParams = Promise<{
  q?: string | string[];
  location?: string | string[];
}>;

type VendorCardData = {
  id: string;
  userId: string;
  businessName: string;
  description: string | null;
  location: string;
  pricePerKg: Prisma.Decimal | null;
  prices: { pricePerKg: Prisma.Decimal }[];
};

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function priceLabel(vendor: VendorCardData): string {
  const price = vendor.prices[0]?.pricePerKg ?? vendor.pricePerKg;
  return price ? `${formatNaira(price)} / kg` : "Price on request";
}

export default async function CustomerVendorsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireCustomer();
  const params = await searchParams;
  const q = firstParam(params.q).trim();
  const location = firstParam(params.location).trim();

  const where: Prisma.VendorProfileWhereInput = {
    status: "APPROVED",
    active: true,
    ...(q
      ? {
          OR: [
            { businessName: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { location: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(location
      ? { location: { contains: location, mode: "insensitive" } }
      : {}),
  };

  const vendors = await prisma.vendorProfile.findMany({
    where,
    orderBy: { businessName: "asc" },
    select: {
      id: true,
      userId: true,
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
  });

  const follows = await prisma.follow.findMany({
    where: { customerId: user.id, vendorId: { in: vendors.map((vendor) => vendor.userId) } },
    select: { vendorId: true },
  });
  const followedVendorIds = new Set(follows.map((follow) => follow.vendorId));

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Discover
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
          Approved gas vendors
        </h1>
        <p className="max-w-2xl text-base leading-7 text-ink-600">
          Browse verified businesses, compare current prices and follow the vendors you trust.
        </p>
      </header>

      <NearestVendorFinder />

      <VendorSearchForm q={q} location={location} />

      {vendors.length === 0 ? (
        <EmptyState
          title="No vendors match your search"
          description="Try a broader keyword or location. Only approved, active vendors are shown."
          action={
            <Button href="/customer/vendors" variant="secondary" size="sm">
              Clear filters
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {vendors.map((vendor) => (
            <li key={vendor.id} className="h-full">
              <Card className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status="Verified" />
                  <Badge tone="neutral">Gas business</Badge>
                </div>

                <h2 className="mt-5 text-xl font-semibold tracking-tight text-ink-950">
                  {vendor.businessName}
                </h2>
                <p className="mt-1 text-sm text-ink-500">{vendor.location}</p>
                <p className="mt-3 flex-1 text-sm leading-6 text-ink-600">
                  {vendor.description?.trim() || "No description provided."}
                </p>

                <div className="mt-5 rounded-xl bg-surface-sunken px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">
                    Current price
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-brand-800">
                    {priceLabel(vendor)}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button href={`/customer/vendors/${vendor.id}`} variant="secondary" size="sm">
                    View business
                  </Button>
                  <FollowForm
                    vendorId={vendor.id}
                    following={followedVendorIds.has(vendor.userId)}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
