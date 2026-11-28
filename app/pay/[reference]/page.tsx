import Link from "next/link";
import { notFound } from "next/navigation";
import { PaymentStatus } from "@prisma/client";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { PaymentPanel } from "@/components/payment/PaymentPanel";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function PayPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const user = await requireUser();

  if (user.role !== "CUSTOMER" || reference.length > 255) notFound();

  const order = await prisma.order.findUnique({
    where: { reference },
    select: {
      id: true,
      reference: true,
      customerId: true,
      status: true,
      total: true,
      deliveryAddress: true,
      createdAt: true,
      vendor: { select: { name: true } },
      payment: {
        select: { status: true, accessCode: true, paidAt: true },
      },
    },
  });

  if (!order || order.customerId !== user.id) notFound();

  return (
    <main className="min-h-screen bg-surface-sunken px-4 py-10 text-ink-900 sm:px-6 lg:py-16">
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <header className="space-y-3">
          <Link
            href="/"
            aria-label="Back to DoorGas home"
            className="inline-flex items-center gap-2 rounded-xl text-brand-700 transition-colors hover:text-brand-800 dg-focus-ring"
          >
            <span aria-hidden="true">←</span>
            <BrandLogo />
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Pay for your order</h1>
          <p className="text-sm leading-6 text-ink-600">
            Payments are verified with Paystack on the server before an order is confirmed.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <PaymentPanel
            reference={order.reference}
            formattedTotal={formatNaira(order.total)}
            orderStatus={order.status}
            paymentStatus={order.payment?.status ?? "NO PAYMENT RECORD"}
            accessCode={order.payment?.accessCode ?? null}
            environmentReady={Boolean(process.env.PAYSTACK_SECRET_KEY)}
            verified={order.payment?.status === PaymentStatus.SUCCESS}
          />

          <Card title="Order summary">
            <dl className="space-y-5 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Vendor
                </dt>
                <dd className="mt-1 font-medium text-ink-900">
                  {order.vendor.name ?? "DoorGas vendor"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Delivery address
                </dt>
                <dd className="mt-1 leading-6 text-ink-800">{order.deliveryAddress}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Placed on
                </dt>
                <dd className="mt-1 text-ink-800">
                  {order.createdAt.toLocaleString("en-NG", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                  Order state
                </dt>
                <dd className="mt-2">
                  <Badge tone="brand">{order.status}</Badge>
                </dd>
              </div>
              {order.payment?.paidAt ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
                    Server-confirmed at
                  </dt>
                  <dd className="mt-1 text-ink-800">
                    {order.payment.paidAt.toLocaleString("en-NG", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Card>
        </div>
      </div>
    </main>
  );
}
