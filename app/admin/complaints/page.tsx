import { ComplaintForm } from "@/components/admin/ComplaintForm";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function AdminComplaintsPage() {
  const complaints = await prisma.complaint.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      subject: true,
      description: true,
      status: true,
      resolution: true,
      createdAt: true,
      user: { select: { email: true } },
      order: { select: { reference: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Customer support
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Complaints</h1>
        <p className="mt-2 text-sm text-ink-500">
          Review reported issues and record the outcome for the customer.
        </p>
      </div>

      {complaints.length === 0 ? (
        <EmptyState
          title="No complaints"
          description="Customer complaints will appear here when submitted."
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {complaints.map((complaint) => (
            <Card
              key={complaint.id}
              title={complaint.subject}
              description={formatDate(complaint.createdAt)}
              headerAction={<StatusBadge status={complaint.status} />}
            >
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Submitted by
                  </p>
                  <p className="mt-1 text-sm text-ink-800">{complaint.user.email}</p>
                  {complaint.order ? (
                    <p className="mt-1 text-sm text-ink-500">
                      Order: {complaint.order.reference}
                    </p>
                  ) : null}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Description
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-ink-700">
                    {complaint.description}
                  </p>
                </div>
                <ComplaintForm
                  complaintId={complaint.id}
                  status={complaint.status}
                  resolution={complaint.resolution}
                  subject={complaint.subject}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
