import { notFound } from "next/navigation";
import { CancelOrderForm } from "@/components/customer/CancelOrderForm";
import { requireCustomer } from "@/components/customer/guard";
import { canShowPayNow } from "@/components/customer/order-status";
import LiveDeliveryMap from "@/components/maps/LiveDeliveryMap";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const user = await requireCustomer();

  const order = await prisma.order.findFirst({
    where: { reference, customerId: user.id },
    select: {
      id: true,
      reference: true,
      status: true,
      quantityKg: true,
      pricePerKg: true,
      subtotal: true,
      deliveryFee: true,
      total: true,
      deliveryAddress: true,
      deliveryInstructions: true,
      createdAt: true,
      updatedAt: true,
      vendor: {
        select: {
          vendorProfile: {
            select: {
              businessName: true,
              locations: {
                orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }],
                take: 1,
                select: { latitude: true, longitude: true, address: true },
              },
            },
          },
        },
      },
      items: {
        select: { id: true, description: true, quantityKg: true, unitPrice: true, lineTotal: true },
      },
      payment: {
        select: { status: true, reference: true, amount: true, accessCode: true },
      },
      delivery: {
        select: {
          status: true,
          personnel: {
            select: {
              currentLatitude: true,
              currentLongitude: true,
              locationUpdatedAt: true,
              user: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!order) notFound();

  const vendorName = order.vendor.vendorProfile?.businessName ?? "Gas vendor";
  const paymentStatus = order.payment?.status ?? "PENDING";
  const canPay = canShowPayNow(order.status, order.payment?.status);
  const delivery = order.delivery;
  const courier = delivery?.personnel;
  const courierLatitude = courier?.currentLatitude ? courier.currentLatitude.toNumber() : null;
  const courierLongitude = courier?.currentLongitude ? courier.currentLongitude.toNumber() : null;
  const vendorLocation = order.vendor.vendorProfile?.locations[0];
  const vendorLatitude = vendorLocation?.latitude ? vendorLocation.latitude.toNumber() : null;
  const vendorLongitude = vendorLocation?.longitude ? vendorLocation.longitude.toNumber() : null;
  const hasTrackingMap = vendorLatitude !== null && vendorLongitude !== null;

  return (
    <div className="space-y-8">
      <Button href="/customer/orders" variant="ghost" size="sm">
        ← Back to orders
      </Button>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
            Order details
          </p>
          <h1 className="font-mono text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
            {order.reference}
          </h1>
          <p className="text-sm text-ink-500">Placed {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={order.status} />
          {canPay ? (
            <Button href={`/pay/${order.reference}`} size="sm">
              Pay now
            </Button>
          ) : null}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card title="Items">
            <ul className="divide-y divide-surface-border">
              {order.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="font-semibold text-ink-900">{item.description}</p>
                    <p className="mt-1 text-sm text-ink-500">
                      {item.quantityKg.toString()} kg × {formatNaira(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums text-ink-900">
                    {formatNaira(item.lineTotal)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Delivery">
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-semibold text-ink-800">Vendor</dt>
                <dd className="mt-1 text-ink-600">{vendorName}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-800">Delivery address</dt>
                <dd className="mt-1 leading-6 text-ink-600">{order.deliveryAddress}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-800">Instructions</dt>
                <dd className="mt-1 leading-6 text-ink-600">
                  {order.deliveryInstructions?.trim() || "None provided."}
                </dd>
              </div>
            </dl>
          </Card>

          <Card
            title="Live delivery map"
            description="Track your location, the vendor, and your courier in real time on one map."
          >
            <div className="space-y-5">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-ink-800">Delivery status</dt>
                  <dd className="mt-1">
                    <StatusBadge status={delivery?.status ?? "UNASSIGNED"} />
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-800">Last courier update</dt>
                  <dd className="mt-1 text-ink-600">
                    {courier?.locationUpdatedAt ? formatDate(courier.locationUpdatedAt) : "Not shared yet"}
                  </dd>
                </div>
              </dl>

              <p className="text-sm text-ink-600">
                {courier ? `Courier: ${courier.user.name ?? "Delivery personnel"}` : "No courier has been assigned yet."}
              </p>

              {hasTrackingMap ? (
                <LiveDeliveryMap
                  reference={order.reference}
                  initialVendor={{
                    latitude: vendorLatitude,
                    longitude: vendorLongitude,
                    name: vendorName,
                    address: vendorLocation?.address ?? order.vendor.vendorProfile?.businessName ?? null,
                  }}
                  initialCourier={
                    courierLatitude !== null && courierLongitude !== null
                      ? {
                          latitude: courierLatitude,
                          longitude: courierLongitude,
                          name: courier?.user.name ?? "Courier",
                          locationUpdatedAt: courier?.locationUpdatedAt?.toISOString() ?? null,
                        }
                      : null
                  }
                />
              ) : (
                <p role="status" className="rounded-xl border border-surface-border bg-surface-sunken px-4 py-3 text-sm leading-6 text-ink-600">
                  Vendor map coordinates are not available yet. Ask the vendor to set a primary location.
                </p>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Payment">
            <div className="space-y-4">
              {order.payment ? (
                <StatusBadge status={paymentStatus} />
              ) : (
                <Badge tone="warning">Not initialized</Badge>
              )}
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">Reference</dt>
                  <dd className="text-right font-mono font-semibold text-ink-900">
                    {order.payment?.reference ?? "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">Amount</dt>
                  <dd className="font-semibold tabular-nums text-ink-900">
                    {order.payment ? formatNaira(order.payment.amount) : "—"}
                  </dd>
                </div>
                {order.payment?.accessCode ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-500">Access code</dt>
                    <dd className="text-right font-mono text-ink-900">
                      {order.payment.accessCode}
                    </dd>
                  </div>
                ) : null}
              </dl>
              {!canPay ? (
                <p className="rounded-xl bg-surface-sunken px-4 py-3 text-sm leading-6 text-ink-600">
                  Payment is only confirmed after DoorGas verifies the transaction. This page will
                  never show a paid state without that verification.
                </p>
              ) : null}
            </div>
          </Card>

          <Card title="Totals">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Subtotal</dt>
                <dd className="font-semibold tabular-nums text-ink-900">
                  {formatNaira(order.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-500">Delivery fee</dt>
                <dd className="font-semibold tabular-nums text-ink-900">
                  {formatNaira(order.deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-surface-border pt-3 text-base">
                <dt className="font-bold text-ink-900">Total</dt>
                <dd className="font-bold tabular-nums text-brand-800">
                  {formatNaira(order.total)}
                </dd>
              </div>
            </dl>
          </Card>

          {order.status === "PENDING_PAYMENT" ? (
            <Card title="Cancel order">
              <p className="mb-4 text-sm leading-6 text-ink-500">
                You can cancel this order while payment is still pending.
              </p>
              <CancelOrderForm reference={order.reference} />
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
