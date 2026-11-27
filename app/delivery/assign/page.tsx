import Link from "next/link";
import { OrderStatus } from "@prisma/client";
import { AssignDeliveryForm } from "@/components/delivery/AssignDeliveryForm";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  getAllActivePersonnel,
  getActivePersonnelForVendor,
} from "@/app/delivery/personnel";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AssignDeliveryPage() {
  const user = await requireRole("VENDOR", "ADMIN");
  const isVendor = user.role === "VENDOR";

  const [orders, personnel] = await Promise.all([
    prisma.order.findMany({
      where: {
        status: OrderStatus.READY_FOR_DELIVERY,
        ...(isVendor ? { vendorId: user.id } : {}),
      },
      select: {
        id: true,
        reference: true,
        total: true,
        deliveryAddress: true,
        customer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    isVendor
      ? getActivePersonnelForVendor(user.id)
      : getAllActivePersonnel(),
  ]);

  const assignableOrders = orders.map((order) => ({
    id: order.id,
    reference: order.reference,
    formattedTotal: formatNaira(order.total),
    deliveryAddress: order.deliveryAddress,
    customerName: order.customer.name ?? "Customer",
  }));

  return (
    <main className="min-h-screen bg-surface-sunken px-4 py-10 text-ink-900 sm:px-6 lg:py-16">
      <div className="mx-auto w-full max-w-5xl space-y-8">
        <header className="space-y-2">
          <Link
            href="/delivery"
            className="inline-flex text-sm font-semibold text-brand-700 hover:text-brand-800 dg-focus-ring"
          >
            ← Delivery dashboard
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Assign delivery
          </h1>
          <p className="text-sm leading-6 text-ink-600">
            Assign active, authorised personnel to orders ready for delivery.
          </p>
        </header>

        {assignableOrders.length === 0 || personnel.length === 0 ? (
          <EmptyState
            title="Nothing to assign"
            description={
              assignableOrders.length === 0
                ? "There are no orders currently ready for delivery."
                : "No active delivery personnel are available for assignment."
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <Card title="Ready for delivery">
              <ul className="space-y-3 text-sm">
                {assignableOrders.map((order) => (
                  <li
                    key={order.id}
                    className="rounded-xl border border-surface-border bg-surface-sunken/60 px-4 py-3"
                  >
                    <p className="font-semibold text-ink-900">{order.reference}</p>
                    <p className="mt-1 text-ink-600">
                      {order.customerName} · {order.deliveryAddress}
                    </p>
                    <p className="mt-1 font-medium text-brand-800">
                      {order.formattedTotal}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>

            <Card
              title="Assignment"
              description="Both the order and personnel are validated again on the server."
            >
              <AssignDeliveryForm orders={assignableOrders} personnel={personnel} />
            </Card>
          </div>
        )}
      </div>
    </main>
  );
}
