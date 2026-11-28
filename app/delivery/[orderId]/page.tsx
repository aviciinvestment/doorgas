import Link from "next/link";
import { notFound } from "next/navigation";
import { DeliveryStatusForm } from "@/components/delivery/DeliveryStatusForm";
import { CourierLocationControl } from "@/components/maps/CourierLocationControl";
import { DELIVERY_TARGET_STATUSES, canAdvanceDelivery } from "@/app/delivery/status";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function DeliveryDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const user = await requireRole("DELIVERY", "ADMIN");

  if (!orderId || orderId.length > 255) notFound();

  const delivery = await prisma.delivery.findUnique({
    where: { orderId },
    select: {
      id: true,
      status: true,
      notes: true,
      assignedAt: true,
      deliveredAt: true,
      personnel: {
        select: { id: true, userId: true, user: { select: { name: true, phone: true } } },
      },
      order: {
        select: {
          id: true,
          reference: true,
          status: true,
          total: true,
          deliveryAddress: true,
          deliveryInstructions: true,
          customer: { select: { name: true, phone: true } },
        },
      },
    },
  });

  if (!delivery) notFound();
  if (user.role === "DELIVERY" && delivery.personnel?.userId !== user.id) {
    notFound();
  }

  const isAssignedCourier =
    user.role === "DELIVERY" && delivery.personnel?.userId === user.id;

  const availableStatuses = DELIVERY_TARGET_STATUSES.filter((status) =>
    canAdvanceDelivery(
      { deliveryStatus: delivery.status, orderStatus: delivery.order.status },
      status,
    ),
  );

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
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {delivery.order.reference}
            </h1>
            <Badge tone="brand">{delivery.status}</Badge>
          </div>
          <p className="text-sm leading-6 text-ink-600">
            Order state: {delivery.order.status}. Status updates are validated server-side.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <Card title="Delivery details">
            <dl className="space-y-5 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Customer
                </dt>
                <dd className="mt-1 text-ink-900">
                  {delivery.order.customer.name ?? "Customer"}
                  {delivery.order.customer.phone
                    ? ` · ${delivery.order.customer.phone}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Delivery address
                </dt>
                <dd className="mt-1 leading-6 text-ink-800">
                  {delivery.order.deliveryAddress}
                </dd>
              </div>
              {delivery.order.deliveryInstructions ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                    Instructions
                  </dt>
                  <dd className="mt-1 leading-6 text-ink-800">
                    {delivery.order.deliveryInstructions}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Order total
                </dt>
                <dd className="mt-1 font-semibold text-ink-900">
                  {formatNaira(delivery.order.total)}
                </dd>
              </div>
              {delivery.personnel ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                    Assigned personnel
                  </dt>
                  <dd className="mt-1 text-ink-900">
                    {delivery.personnel.user.name ?? "Personnel"}
                    {delivery.personnel.user.phone
                      ? ` · ${delivery.personnel.user.phone}`
                      : ""}
                  </dd>
                </div>
              ) : null}
              {delivery.notes ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                    Latest notes
                  </dt>
                  <dd className="mt-1 leading-6 text-ink-800">{delivery.notes}</dd>
                </div>
              ) : null}
            </dl>
          </Card>

          <Card
            title="Update status"
            description="Delivery progress and the linked order are updated together."
          >
            <DeliveryStatusForm
              orderId={delivery.order.id}
              reference={delivery.order.reference}
              currentStatus={delivery.status}
              orderStatus={delivery.order.status}
              availableStatuses={availableStatuses}
            />
          </Card>
        </div>

        {isAssignedCourier ? (
          <Card
            title="Share my location"
            description="Your latest coordinates are shown on the customer's order page."
          >
            <CourierLocationControl orderId={delivery.order.id} />
          </Card>
        ) : null}
      </div>
    </main>
  );
}
