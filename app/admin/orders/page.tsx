import { OrderStatus } from "@prisma/client";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { OrderActions } from "@/components/admin/OrderActions";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";
import { canTransition } from "@/lib/order-status";

const filterOptions = [
  { label: "All", value: "" },
  ...Object.values(OrderStatus).map((status) => ({
    label: status.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()),
    value: status,
  })),
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const requested = typeof params.status === "string" ? params.status : "";
  const status = Object.values(OrderStatus).includes(requested as OrderStatus) ? requested : "";

  const [orders, groups] = await Promise.all([
    prisma.order.findMany({
      where: status ? { status: status as OrderStatus } : {},
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        reference: true,
        status: true,
        total: true,
        createdAt: true,
        customer: { select: { email: true } },
        vendor: {
          select: {
            email: true,
            vendorProfile: { select: { businessName: true } },
          },
        },
        payment: { select: { status: true, reference: true } },
      },
    }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts: Record<string, number> = {
    "": groups.reduce((sum, group) => sum + group._count._all, 0),
  };
  for (const group of groups) counts[group.status] = group._count._all;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Order monitoring
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Orders</h1>
        <p className="mt-2 text-sm text-ink-500">
          Monitor the full order lifecycle. Cancellations and refunds follow the permitted
          admin transitions. Record a refund only after processing it in Paystack.
        </p>
      </div>

      <FilterTabs
        basePath="/admin/orders"
        options={filterOptions}
        active={status}
        counts={counts}
      />

      <Card title="All orders" description={`${orders.length} result${orders.length === 1 ? "" : "s"}`} bodyClassName="p-0">
        {orders.length === 0 ? (
          <div className="px-5 py-6 sm:px-6">
            <EmptyState
              title="No orders found"
              description="Try another status filter or check back after a customer places an order."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[75rem] text-left text-sm">
              <thead className="bg-surface-sunken/70 text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Reference</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Customer</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Vendor</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Status</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Total</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Payment</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/70">
                {orders.map((order) => {
                  const canCancel =
                    canTransition(order.status, OrderStatus.CANCELLED, "ADMIN") &&
                    order.payment?.status !== "SUCCESS";
                  const canRefund =
                    canTransition(order.status, OrderStatus.REFUNDED, "ADMIN") &&
                    order.payment?.status === "SUCCESS";

                  return (
                    <tr key={order.id} className="align-top">
                      <td className="px-5 py-4 sm:px-6">
                        <p className="font-semibold text-ink-900">{order.reference}</p>
                        <p className="mt-1 text-xs text-ink-500">
                          {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(order.createdAt)}
                        </p>
                      </td>
                      <td className="px-5 py-4 sm:px-6">{order.customer.email}</td>
                      <td className="px-5 py-4 sm:px-6">
                        <p className="text-ink-800">
                          {order.vendor.vendorProfile?.businessName ?? "Unknown business"}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">{order.vendor.email}</p>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-4 sm:px-6">{formatNaira(order.total)}</td>
                      <td className="px-5 py-4 sm:px-6">
                        <StatusBadge status={order.payment?.status ?? "NO PAYMENT"} />
                        {order.payment?.reference ? (
                          <p className="mt-1 text-xs text-ink-500">{order.payment.reference}</p>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        {canCancel || canRefund ? (
                          <OrderActions
                            orderId={order.id}
                            reference={order.reference}
                            canCancel={canCancel}
                            canRefund={canRefund}
                          />
                        ) : (
                          <span className="text-xs text-ink-500">No admin action available</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
