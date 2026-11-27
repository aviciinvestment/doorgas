import Link from "next/link";
import { OrderStatus } from "@prisma/client";
import { requireCustomer } from "@/components/customer/guard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { prisma } from "@/lib/db";

const activeStatuses: OrderStatus[] = [
  "PENDING_PAYMENT",
  "PAYMENT_CONFIRMED",
  "AWAITING_VENDOR_ACCEPTANCE",
  "ACCEPTED",
  "PREPARING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
];

const quickActions = [
  {
    href: "/customer/vendors",
    title: "Discover vendors",
    description: "Compare approved gas businesses and current per-kilogram prices.",
    cta: "Browse vendors",
  },
  {
    href: "/customer/orders",
    title: "Track your orders",
    description: "Review order history, payment status and delivery progress.",
    cta: "View orders",
  },
  {
    href: "/customer/addresses",
    title: "Manage addresses",
    description: "Keep delivery locations ready before you place your next order.",
    cta: "Manage addresses",
  },
  {
    href: "/customer/reviews",
    title: "Share feedback",
    description: "Review delivered orders and help other customers choose well.",
    cta: "View reviews",
  },
];

export default async function CustomerOverviewPage() {
  const user = await requireCustomer();

  const [followingCount, activeOrderCount, completedOrderCount, reviewCount] =
    await Promise.all([
      prisma.follow.count({
        where: {
          customerId: user.id,
          vendor: { vendorProfile: { status: "APPROVED", active: true } },
        },
      }),
      prisma.order.count({
        where: { customerId: user.id, status: { in: activeStatuses } },
      }),
      prisma.order.count({
        where: { customerId: user.id, status: "DELIVERED" },
      }),
      prisma.review.count({ where: { customerId: user.id } }),
    ]);

  const stats = [
    { label: "Vendors followed", value: followingCount },
    { label: "Active orders", value: activeOrderCount },
    { label: "Completed orders", value: completedOrderCount },
    { label: "Reviews written", value: reviewCount },
  ];

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Customer overview
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
          Welcome back, {user.name?.trim() || "customer"}.
        </h1>
        <p className="max-w-2xl text-base leading-7 text-ink-600">
          Follow trusted gas businesses, compare prices and keep every order, payment and
          delivery in one place.
        </p>
      </header>

      <section aria-label="Your DoorGas activity" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <p className="text-sm font-medium text-ink-500">{stat.label}</p>
            <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-ink-950">
              {stat.value}
            </p>
          </Card>
        ))}
      </section>

      <section aria-labelledby="quick-actions-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="quick-actions-heading" className="text-2xl font-bold tracking-tight text-ink-950">
              Quick actions
            </h2>
            <p className="mt-1 text-sm text-ink-500">Pick up where you left off.</p>
          </div>
          <Button href="/customer/vendors" size="sm">
            Find gas
          </Button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {quickActions.map((action) => (
            <Card key={action.href} className="flex h-full flex-col" bodyClassName="flex flex-1 flex-col">
              <h3 className="text-lg font-semibold text-ink-900">{action.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-ink-500">{action.description}</p>
              <Link
                href={action.href}
                className="mt-5 inline-flex w-fit items-center gap-2 rounded-lg text-sm font-semibold text-brand-700 underline-offset-4 hover:underline dg-focus-ring"
              >
                {action.cta}
                <span aria-hidden="true">→</span>
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
