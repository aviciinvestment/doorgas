import { ComplaintForm } from "@/components/customer/ComplaintForm";
import { requireCustomer } from "@/components/customer/guard";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(date);
}

export default async function CustomerComplaintsPage() {
  const user = await requireCustomer();

  const [complaints, orders] = await Promise.all([
    prisma.complaint.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        subject: true,
        description: true,
        status: true,
        resolution: true,
        createdAt: true,
        order: { select: { reference: true } },
      },
    }),
    prisma.order.findMany({
      where: { customerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, reference: true },
    }),
  ]);

  const orderOptions = orders.map((order) => ({
    id: order.id,
    label: order.reference,
  }));

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Support
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
          Complaints
        </h1>
        <p className="max-w-2xl text-base leading-7 text-ink-600">
          Report a problem with an order or a vendor. Include the related order when applicable so
          the team can investigate quickly.
        </p>
      </header>

      <Card title="Submit a complaint">
        <ComplaintForm orders={orderOptions} />
      </Card>

      <section aria-labelledby="complaint-history-heading" className="space-y-4">
        <h2 id="complaint-history-heading" className="text-2xl font-bold tracking-tight text-ink-950">
          Complaint history
        </h2>

        {complaints.length === 0 ? (
          <EmptyState
            title="No complaints submitted"
            description="Complaints you submit will appear here with their current status."
          />
        ) : (
          <ul className="grid gap-5 lg:grid-cols-2">
            {complaints.map((complaint) => (
              <li key={complaint.id}>
                <Card className="h-full" bodyClassName="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold text-ink-900">{complaint.subject}</h3>
                    <StatusBadge status={complaint.status} />
                  </div>
                  <p className="text-sm leading-6 text-ink-600">{complaint.description}</p>
                  {complaint.resolution ? (
                    <p className="rounded-xl bg-success-light px-4 py-3 text-sm leading-6 text-success-dark">
                      {complaint.resolution}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap justify-between gap-2 text-xs text-ink-500">
                    <span>Submitted {formatDate(complaint.createdAt)}</span>
                    {complaint.order?.reference ? (
                      <span className="font-mono">{complaint.order.reference}</span>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
