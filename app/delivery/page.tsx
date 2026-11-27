import Link from "next/link";
import { DeliveryStatus } from "@prisma/client";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function DeliveryDashboardPage() {
  const user = await requireRole("DELIVERY", "ADMIN");

  let personnelId: string | undefined;
  if (user.role === "DELIVERY") {
    const personnel = await prisma.deliveryPersonnel.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!personnel) {
      return (
        <main className="min-h-screen bg-surface-sunken px-4 py-10 text-ink-900 sm:px-6 lg:py-16">
          <div className="mx-auto w-full max-w-5xl">
            <EmptyState
              title="No delivery profile"
              description="Your account is not linked to delivery personnel yet. Contact an administrator."
            />
          </div>
        </main>
      );
    }
    personnelId = personnel.id;
  }

  const deliveries = await prisma.delivery.findMany({
    where: personnelId ? { personnelId } : { personnelId: { not: null } },
    select: {
      id: true,
      status: true,
      assignedAt: true,
      deliveredAt: true,
      order: {
        select: {
          id: true,
          reference: true,
          status: true,
          total: true,
          deliveryAddress: true,
          customer: { select: { name: true, phone: true } },
        },
      },
      personnel: {
        select: { user: { select: { name: true } } },
      },
    },
    orderBy: { assignedAt: "desc" },
    take: 50,
  });

  return (
    <main className="min-h-screen bg-surface-sunken px-4 py-10 text-ink-900 sm:px-6 lg:py-16">
      <div className="mx-auto w-full max-w-5xl space-y-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
              DoorGas operations
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Delivery dashboard
            </h1>
            <p className="text-sm leading-6 text-ink-600">
              Assigned deliveries and their current progress.
            </p>
          </div>
          {user.role === "ADMIN" ? (
            <Link
              href="/delivery/assign"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-700 px-5 text-sm font-semibold text-white shadow-soft hover:bg-brand-800 dg-focus-ring"
            >
              Assign a delivery
            </Link>
          ) : null}
        </header>

        {deliveries.length === 0 ? (
          <EmptyState
            title="No assigned deliveries"
            description="Deliveries assigned to you will appear here."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {deliveries.map((delivery) => (
              <Card
                key={delivery.id}
                title={delivery.order.reference}
                description={delivery.order.deliveryAddress}
                headerAction={<Badge tone="brand">{delivery.status}</Badge>}
              >
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Customer</dt>
                    <dd className="text-right font-medium text-ink-900">
                      {delivery.order.customer.name ?? "Customer"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Total</dt>
                    <dd className="font-medium text-ink-900">
                      {formatNaira(delivery.order.total)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Order state</dt>
                    <dd className="text-right font-medium text-ink-900">
                      {delivery.order.status}
                    </dd>
                  </div>
                  {delivery.personnel ? (
                    <div className="flex justify-between gap-4">
                      <dt className="text-ink-500">Personnel</dt>
                      <dd className="text-right font-medium text-ink-900">
                        {delivery.personnel.user.name ?? "Personnel"}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/delivery/${delivery.order.id}`}
                    className="inline-flex h-10 items-center rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800 dg-focus-ring"
                  >
                    View and update
                  </Link>
                  <Badge
                    tone={
                      delivery.status === DeliveryStatus.DELIVERED ? "success" : "warning"
                    }
                  >
                    {delivery.assignedAt
                      ? `Assigned ${delivery.assignedAt.toLocaleDateString("en-NG")}`
                      : "Awaiting assignment time"}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
