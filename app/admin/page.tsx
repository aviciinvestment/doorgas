import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";

function toCountMap(rows: Array<{ key: string; count: number }>): Record<string, number> {
  return Object.fromEntries(rows.map((row) => [row.key, row.count]));
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function AdminOverviewPage() {
  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const [
    userGroups,
    vendorGroups,
    orderGroups,
    paymentGroups,
    openComplaints,
    complaintsInReview,
    todayOrders,
    pendingVerifications,
    recentOrders,
  ] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.vendorProfile.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.payment.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.complaint.count({ where: { status: "OPEN" } }),
    prisma.complaint.count({ where: { status: "IN_REVIEW" } }),
    prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.vendorVerification.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        createdAt: true,
        vendor: {
          select: {
            id: true,
            businessName: true,
            location: true,
            user: { select: { email: true } },
          },
        },
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        reference: true,
        status: true,
        total: true,
        createdAt: true,
        customer: { select: { email: true } },
        vendor: {
          select: {
            vendorProfile: { select: { businessName: true } },
          },
        },
        payment: { select: { status: true } },
      },
    }),
  ]);

  const usersByRole = toCountMap(
    userGroups.map((row) => ({ key: row.role, count: row._count._all })),
  );
  const vendorsByStatus = toCountMap(
    vendorGroups.map((row) => ({ key: row.status, count: row._count._all })),
  );
  const ordersByStatus = toCountMap(
    orderGroups.map((row) => ({ key: row.status, count: row._count._all })),
  );
  const paymentsByStatus = toCountMap(
    paymentGroups.map((row) => ({ key: row.status, count: row._count._all })),
  );

  const totalUsers = userGroups.reduce((sum, row) => sum + row._count._all, 0);
  const totalVendors = vendorGroups.reduce((sum, row) => sum + row._count._all, 0);
  const totalOrders = orderGroups.reduce((sum, row) => sum + row._count._all, 0);
  const totalPayments = paymentGroups.reduce((sum, row) => sum + row._count._all, 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Platform oversight
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">
          Admin overview
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Live counts and queue status across DoorGas.
        </p>
      </div>

      <section aria-label="Platform statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AdminStatCard
          label="Users"
          value={totalUsers}
          detail={`${usersByRole.CUSTOMER ?? 0} customers · ${usersByRole.VENDOR ?? 0} vendors · ${usersByRole.ADMIN ?? 0} admins · ${usersByRole.DELIVERY ?? 0} delivery`}
        />
        <AdminStatCard
          label="Vendors"
          value={totalVendors}
          detail={`${vendorsByStatus.PENDING ?? 0} pending · ${vendorsByStatus.APPROVED ?? 0} approved · ${vendorsByStatus.SUSPENDED ?? 0} suspended`}
        />
        <AdminStatCard
          label="Orders"
          value={totalOrders}
          detail={`${todayOrders} placed today · ${ordersByStatus.DELIVERED ?? 0} delivered · ${ordersByStatus.CANCELLED ?? 0} cancelled`}
        />
        <AdminStatCard
          label="Payments"
          value={totalPayments}
          detail={`${paymentsByStatus.SUCCESS ?? 0} successful · ${paymentsByStatus.PENDING ?? 0} pending · ${paymentsByStatus.FAILED ?? 0} failed`}
        />
        <AdminStatCard
          label="Open complaints"
          value={openComplaints}
          detail={`${complaintsInReview} in review`}
        />
        <AdminStatCard
          label="Today's orders"
          value={todayOrders}
          detail="Orders created since midnight UTC"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card
          title="Pending verifications"
          description="Vendor applications awaiting a decision"
          headerAction={
            <Link href="/admin/vendors?status=PENDING" className="text-sm font-semibold text-brand-700 dg-focus-ring">
              View all
            </Link>
          }
          bodyClassName="p-0"
        >
          {pendingVerifications.length === 0 ? (
            <div className="px-5 py-6 sm:px-6">
              <EmptyState title="No pending verifications" description="New vendor applications will appear here." />
            </div>
          ) : (
            <div className="divide-y divide-surface-border/70">
              {pendingVerifications.map((verification) => (
                <div
                  key={verification.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"
                >
                  <div>
                    <p className="font-semibold text-ink-900">
                      {verification.vendor.businessName}
                    </p>
                    <p className="text-sm text-ink-500">
                      {verification.vendor.user.email} · {verification.vendor.location}
                    </p>
                    <p className="mt-1 text-xs text-ink-400">
                      Submitted {formatDate(verification.createdAt)}
                    </p>
                  </div>
                  <Link
                    href="/admin/vendors?status=PENDING"
                    className="text-sm font-semibold text-brand-700 dg-focus-ring"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title="Recent orders"
          description="Latest platform order activity"
          headerAction={
            <Link href="/admin/orders" className="text-sm font-semibold text-brand-700 dg-focus-ring">
              View all
            </Link>
          }
          bodyClassName="p-0"
        >
          {recentOrders.length === 0 ? (
            <div className="px-5 py-6 sm:px-6">
              <EmptyState title="No orders yet" description="Customer orders will appear here." />
            </div>
          ) : (
            <div className="divide-y divide-surface-border/70">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"
                >
                  <div>
                    <p className="font-semibold text-ink-900">{order.reference}</p>
                    <p className="text-sm text-ink-500">
                      {order.customer.email} · {order.vendor.vendorProfile?.businessName ?? "Unknown business"}
                    </p>
                    <p className="mt-1 text-xs text-ink-400">
                      {formatDate(order.createdAt)} · {formatNaira(order.total)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={order.payment?.status ?? "NO PAYMENT"} />
                    <StatusBadge status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
