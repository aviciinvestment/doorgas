import { FilterTabs } from "@/components/admin/FilterTabs";
import { VendorActions } from "@/components/admin/VendorActions";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

const statuses = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;

const filterOptions = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Suspended", value: "SUSPENDED" },
];

export default async function AdminVendorsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const requested = typeof params.status === "string" ? params.status : "";
  const status = statuses.includes(requested as (typeof statuses)[number]) ? requested : "";

  const [vendors, groups] = await Promise.all([
    prisma.vendorProfile.findMany({
      where: status ? { status: status as (typeof statuses)[number] } : {},
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true, name: true } },
        _count: { select: { documents: true, verifications: true } },
      },
    }),
    prisma.vendorProfile.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts: Record<string, number> = { "": vendors.length };
  for (const group of groups) counts[group.status] = group._count._all;
  if (status) counts[""] = groups.reduce((sum, group) => sum + group._count._all, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Verification and moderation
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Vendors</h1>
        <p className="mt-2 text-sm text-ink-500">
          Review applications and control which businesses can receive orders.
        </p>
      </div>

      <FilterTabs
        basePath="/admin/vendors"
        options={filterOptions}
        active={status}
        counts={counts}
      />

      <Card title="All vendors" description={`${vendors.length} result${vendors.length === 1 ? "" : "s"}`} bodyClassName="p-0">
        {vendors.length === 0 ? (
          <div className="px-5 py-6 sm:px-6">
            <EmptyState
              title="No vendors found"
              description="Try another status filter or check back after a new application."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[70rem] text-left text-sm">
              <thead className="bg-surface-sunken/70 text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Business</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Owner</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Status</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Active</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Price / kg</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Location</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Documents</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/70">
                {vendors.map((vendor) => (
                  <tr key={vendor.id} className="align-top">
                    <td className="px-5 py-4 sm:px-6">
                      <p className="font-semibold text-ink-900">{vendor.businessName}</p>
                      <p className="mt-1 text-xs text-ink-500">
                        {vendor._count.verifications} review{vendor._count.verifications === 1 ? "" : "s"}
                      </p>
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <p className="text-ink-800">{vendor.user.email}</p>
                      {vendor.user.name ? (
                        <p className="mt-1 text-xs text-ink-500">{vendor.user.name}</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <StatusBadge status={vendor.status} />
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <StatusBadge status={vendor.active ? "Active" : "Inactive"} />
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      {vendor.pricePerKg ? formatNaira(vendor.pricePerKg) : "Not set"}
                    </td>
                    <td className="px-5 py-4 sm:px-6">{vendor.location}</td>
                    <td className="px-5 py-4 sm:px-6">{vendor._count.documents}</td>
                    <td className="px-5 py-4 sm:px-6">
                      <VendorActions
                        vendorId={vendor.id}
                        active={vendor.active}
                        businessName={vendor.businessName}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
