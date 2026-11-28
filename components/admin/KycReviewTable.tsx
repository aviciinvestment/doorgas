import { KycReviewForm } from "@/components/admin/KycReviewForm";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { KycDocumentLink } from "@/app/kyc/_lib";

export interface KycReviewRow {
  id: string;
  status: string;
  ownerEmail: string;
  submittedAt: string;
  coordinates: string | null;
  documents: KycDocumentLink[];
  notes: string | null;
}

export interface KycReviewTableProps {
  kind: "vendor" | "courier";
  title: string;
  description: string;
  rows: KycReviewRow[];
}

export function KycReviewTable({
  kind,
  title,
  description,
  rows,
}: KycReviewTableProps) {
  return (
    <Card title={title} description={description} bodyClassName="p-0">
      {rows.length === 0 ? (
        <div className="px-5 py-6 sm:px-6">
          <EmptyState
            title="No submissions"
            description="KYC submissions will appear here when applicants send them."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[76rem] text-left text-sm">
            <thead className="bg-surface-sunken/70 text-xs uppercase tracking-wide text-ink-500">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Owner</th>
                <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Status</th>
                <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Submitted</th>
                <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Coordinates</th>
                <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Documents</th>
                <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Notes</th>
                <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/70">
              {rows.map((row) => (
                <tr key={row.id} className="align-top">
                  <td className="px-5 py-4 sm:px-6">
                    <Badge tone="neutral">{kind}</Badge>
                    <p className="mt-2 font-medium text-ink-900">{row.ownerEmail}</p>
                  </td>
                  <td className="px-5 py-4 sm:px-6">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-5 py-4 text-ink-600 sm:px-6">{row.submittedAt}</td>
                  <td className="px-5 py-4 text-ink-600 sm:px-6">
                    {row.coordinates ?? (
                      <span className="text-ink-400">Not captured</span>
                    )}
                  </td>
                  <td className="px-5 py-4 sm:px-6">
                    {row.documents.length === 0 ? (
                      <span className="text-ink-400">No document links</span>
                    ) : (
                      <ul className="space-y-1">
                        {row.documents.map((document) => (
                          <li key={document.field}>
                            <a
                              href={document.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 dg-focus-ring"
                            >
                              {document.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="max-w-[16rem] px-5 py-4 text-ink-600 sm:px-6">
                    {row.notes ?? <span className="text-ink-400">—</span>}
                  </td>
                  <td className="px-5 py-4 sm:px-6">
                    <KycReviewForm
                      kind={kind}
                      submissionId={row.id}
                      ownerEmail={row.ownerEmail}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default KycReviewTable;
