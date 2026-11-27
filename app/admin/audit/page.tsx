import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { prisma } from "@/lib/db";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function AdminAuditPage() {
  const logs = await prisma.adminActivityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      action: true,
      entity: true,
      entityId: true,
      metadata: true,
      createdAt: true,
      admin: { select: { email: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Accountability
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Audit log</h1>
        <p className="mt-2 text-sm text-ink-500">
          Recent administrative actions with target records and minimal metadata.
        </p>
      </div>

      <Card title="Recent activity" description={`Latest ${logs.length} entries`} bodyClassName="p-0">
        {logs.length === 0 ? (
          <div className="px-5 py-6 sm:px-6">
            <EmptyState
              title="No activity recorded"
              description="Administrative actions will appear here after the first decision."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] text-left text-sm">
              <thead className="bg-surface-sunken/70 text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">When</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Admin</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Action</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Target</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/70">
                {logs.map((log) => (
                  <tr key={log.id} className="align-top">
                    <td className="px-5 py-4 text-ink-600 sm:px-6">{formatDate(log.createdAt)}</td>
                    <td className="px-5 py-4 sm:px-6">{log.admin.email}</td>
                    <td className="px-5 py-4 sm:px-6">
                      <Badge tone="brand">{log.action}</Badge>
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <p className="font-medium text-ink-800">{log.entity}</p>
                      {log.entityId ? (
                        <p className="mt-1 break-all text-xs text-ink-500">{log.entityId}</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <code className="block max-w-md break-all whitespace-pre-wrap text-xs text-ink-600">
                        {JSON.stringify(log.metadata ?? null)}
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
