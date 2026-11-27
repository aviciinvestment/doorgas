import { OrderStatus } from "@prisma/client";
import {
  ACTIVE_ORDER_STATUSES,
  formatDateTime,
  getVendorProfile,
  requireVendorUser,
  statusLabel,
} from "@/app/vendor/_lib";
import { VendorProfileNotice } from "@/components/vendor/VendorProfileNotice";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

export default async function VendorDashboardPage() {
  const user = await requireVendorUser();
  if (!user.vendorProfileId) return null;

  const [profile, pendingOrders, activeOrders, completedOrders, recentOrders] = await Promise.all([
    getVendorProfile(user.id),
    prisma.order.count({
      where: { vendorId: user.id, status: OrderStatus.AWAITING_VENDOR_ACCEPTANCE },
    }),
    prisma.order.count({
      where: { vendorId: user.id, status: { in: [...ACTIVE_ORDER_STATUSES] } },
    }),
    prisma.order.count({
      where: { vendorId: user.id, status: OrderStatus.DELIVERED },
    }),
    prisma.order.findMany({
      where: { vendorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        reference: true,
        quantityKg: true,
        total: true,
        status: true,
        createdAt: true,
        customer: { select: { name: true, email: true } },
        payment: { select: { status: true } },
      },
    }),
  ]);

  if (!profile) return <VendorProfileNotice />;

  const currentPrice = profile.pricePerKg ?? profile.prices[0]?.pricePerKg ?? null;
  const verificationStatus = statusLabel(profile.status);
  const stats = [
    { label: "Awaiting acceptance", value: String(pendingOrders) },
    { label: "Active orders", value: String(activeOrders) },
    { label: "Completed orders", value: String(completedOrders) },
    { label: "Current price", value: currentPrice ? formatNaira(currentPrice) : "Not set" },
    { label: "Verification", value: verificationStatus },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
            Business overview
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">
            {profile.businessName}
          </h1>
          <p className="mt-2 text-sm text-ink-600">
            {profile.location} · {profile.active ? "Accepting orders" : "Orders paused"}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button href="/vendor/orders" variant="secondary">
            View orders
          </Button>
          <Button href="/vendor/prices">Update price</Button>
        </div>
      </header>

      <section aria-label="Business statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">
              {stat.label}
            </p>
            <div className="mt-3">
              {stat.label === "Verification" ? (
                <StatusBadge status={stat.value} />
              ) : (
                <p className="text-2xl font-bold tabular-nums tracking-tight text-ink-950">
                  {stat.value}
                </p>
              )}
            </div>
          </Card>
        ))}
      </section>

      <Card
        title="Recent orders"
        description="The five newest orders for your business."
        headerAction={
          <Button href="/vendor/orders" size="sm" variant="ghost">
            View all
          </Button>
        }
      >
        {recentOrders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="New customer orders will appear here as soon as they are placed."
          />
        ) : (
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-surface-border text-xs uppercase tracking-[0.1em] text-ink-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    Customer
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    Reference
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    Quantity
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    Total
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    Payment
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    Placed
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/70">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="text-ink-700">
                    <td className="px-5 py-4 sm:px-6">
                      <span className="block font-medium text-ink-900">
                        {order.customer.name ?? order.customer.email}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-500">
                        {order.customer.email}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs sm:px-6">{order.reference}</td>
                    <td className="px-5 py-4 tabular-nums sm:px-6">
                      {order.quantityKg.toFixed(2)} kg
                    </td>
                    <td className="px-5 py-4 font-semibold tabular-nums sm:px-6">
                      {formatNaira(order.total)}
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <StatusBadge status={statusLabel(order.payment?.status ?? "PENDING")} />
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <StatusBadge status={statusLabel(order.status)} />
                    </td>
                    <td className="px-5 py-4 text-xs text-ink-500 sm:px-6">
                      {formatDateTime(order.createdAt)}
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
