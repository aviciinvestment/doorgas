import Link from "next/link";
import { canShowPayNow } from "@/components/customer/order-status";
import { requireCustomer } from "@/components/customer/guard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(date);
}

export default async function CustomerOrdersPage() {
  const user = await requireCustomer();

  const orders = await prisma.order.findMany({
    where: { customerId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      reference: true,
      status: true,
      total: true,
      createdAt: true,
      vendor: {
        select: { vendorProfile: { select: { businessName: true } } },
      },
      payment: { select: { status: true } },
    },
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
            Your purchases
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
            Orders
          </h1>
          <p className="max-w-2xl text-base leading-7 text-ink-600">
            Review order references, payment status and totals, then open any order for full
            details.
          </p>
        </div>
        <Button href="/customer/vendors" variant="secondary" size="sm">
          Place a new order
        </Button>
      </header>

      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="When you place an order, its reference, status and total will appear here."
          action={
            <Button href="/customer/vendors" size="sm">
              Browse vendors
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {orders.map((order) => {
            const vendorName = order.vendor.vendorProfile?.businessName ?? "Gas vendor";
            const canPay = canShowPayNow(order.status, order.payment?.status);

            return (
              <li key={order.id}>
                <Card className="h-full" bodyClassName="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">
                        Reference
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-ink-900">
                        {order.reference}
                      </p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  <dl className="grid gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-ink-500">Vendor</dt>
                      <dd className="mt-1 font-semibold text-ink-900">{vendorName}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-500">Placed</dt>
                      <dd className="mt-1 font-semibold text-ink-900">
                        {formatDate(order.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-500">Total</dt>
                      <dd className="mt-1 font-bold tabular-nums text-brand-800">
                        {formatNaira(order.total)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-500">Payment</dt>
                      <dd className="mt-1 font-semibold text-ink-900">
                        {order.payment?.status ?? "PENDING"}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-3">
                    <Button
                      href={`/customer/orders/${order.reference}`}
                      variant="secondary"
                      size="sm"
                    >
                      View details
                    </Button>
                    {canPay ? (
                      <Button href={`/pay/${order.reference}`} size="sm">
                        Pay now
                      </Button>
                    ) : null}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-sm text-ink-500">
        Need an older receipt? Open the order and use its reference for support.
      </p>
    </div>
  );
}
