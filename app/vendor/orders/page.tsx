import Link from "next/link";
import {
  ORDER_FILTERS,
  formatDateTime,
  parseOrderFilter,
  requireVendorUser,
  statusLabel,
} from "@/app/vendor/_lib";
import { VendorOrderActions } from "@/components/vendor/VendorOrderActions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

type OrdersPageProps = {
  searchParams: Promise<{ status?: string | string[] }>;
};

export default async function VendorOrdersPage({ searchParams }: OrdersPageProps) {
  const user = await requireVendorUser();
  if (!user.vendorProfileId) return null;

  const params = await searchParams;
  const selectedFilter = parseOrderFilter(params.status);

  const orders = await prisma.order.findMany({
    where: {
      vendorId: user.id,
      ...(selectedFilter === "ALL" ? {} : { status: selectedFilter }),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      reference: true,
      quantityKg: true,
      total: true,
      deliveryAddress: true,
      status: true,
      createdAt: true,
      customer: { select: { name: true, email: true } },
      payment: { select: { status: true } },
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
          Order management
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Orders</h1>
        <p className="mt-2 text-sm text-ink-600">
          Accept new orders, prepare them and mark them ready for delivery.
        </p>
      </header>

      <nav aria-label="Filter orders by status" className="flex flex-wrap gap-2">
        {ORDER_FILTERS.map((filter) => {
          const active = filter.value === selectedFilter;
          const href =
            filter.value === "ALL"
              ? "/vendor/orders"
              : `/vendor/orders?status=${filter.value}`;

          return (
            <Link
              key={filter.value}
              href={href}
              aria-current={active ? "page" : undefined}
              className={[
                "rounded-pill px-3 py-1.5 text-xs font-semibold transition-colors dg-focus-ring",
                active
                  ? "bg-brand-800 text-white"
                  : "border border-surface-border bg-surface-raised text-ink-600 hover:border-brand-300 hover:text-brand-800",
              ].join(" ")}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      <Card
        title="Orders"
        description={`${orders.length} ${orders.length === 1 ? "order" : "orders"} in this view.`}
      >
        {orders.length === 0 ? (
          <EmptyState
            title="No orders in this view"
            description="Try another status filter, or check back when customers place new orders."
            action={
              selectedFilter === "ALL" ? undefined : (
                <Button href="/vendor/orders" size="sm" variant="secondary">
                  Clear filter
                </Button>
              )
            }
          />
        ) : (
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[1040px] text-left text-sm">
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
                    Delivery address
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
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/70">
                {orders.map((order) => (
                  <tr key={order.id} className="align-top text-ink-700">
                    <td className="px-5 py-4 sm:px-6">
                      <span className="block font-medium text-ink-900">
                        {order.customer.name ?? order.customer.email}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-500">
                        {order.customer.email}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs sm:px-6"><Link href={`/vendor/orders/${order.id}`} className="text-brand-700 underline decoration-brand-300 underline-offset-4 dg-focus-ring">{order.reference}</Link></td>
                    <td className="px-5 py-4 tabular-nums sm:px-6">
                      {order.quantityKg.toFixed(2)} kg
                    </td>
                    <td className="px-5 py-4 font-semibold tabular-nums sm:px-6">
                      {formatNaira(order.total)}
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <span
                        className="block max-w-[15rem] truncate text-xs leading-5"
                        title={order.deliveryAddress}
                      >
                        {order.deliveryAddress}
                      </span>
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
                    <td className="px-5 py-4 sm:px-6">
                      <VendorOrderActions orderId={order.id} status={order.status} />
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
