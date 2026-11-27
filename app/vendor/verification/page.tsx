import { VendorStatus } from "@prisma/client";
import {
  formatDateTime,
  getVendorProfile,
  requireVendorUser,
  statusLabel,
} from "@/app/vendor/_lib";
import { VendorProfileNotice } from "@/components/vendor/VendorProfileNotice";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";

function guidanceFor(status: VendorStatus): { title: string; items: string[] } {
  switch (status) {
    case VendorStatus.APPROVED:
      return {
        title: "Keep your approval current",
        items: [
          "Maintain valid documents and update them before they expire.",
          "Keep your business name, location and price accurate.",
          "Continue fulfilling accepted orders within the stated workflow.",
        ],
      };
    case VendorStatus.REJECTED:
      return {
        title: "How to reapply",
        items: [
          "Read the reviewer notes carefully and correct the issues they mention.",
          "Add or replace documents from the profile page.",
          "Contact DoorGas support once your documents are updated.",
        ],
      };
    case VendorStatus.SUSPENDED:
      return {
        title: "What to do next",
        items: [
          "Review any notes from the verification team.",
          "Contact DoorGas support to understand what is required to restore access.",
          "Do not accept new orders until your account is reinstated.",
        ],
      };
    default:
      return {
        title: "What happens next",
        items: [
          "Our verification team reviews your business details and documents.",
          "Add every required document so the review is not delayed.",
          "You will receive an update once a decision has been recorded.",
        ],
      };
  }
}

export default async function VendorVerificationPage() {
  const user = await requireVendorUser();
  if (!user.vendorProfileId) return null;

  const profile = await getVendorProfile(user.id);
  if (!profile) return <VendorProfileNotice />;

  const latestVerification = profile.verifications[0];
  const guidance = guidanceFor(profile.status);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
          Trust and compliance
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Verification</h1>
        <p className="mt-2 text-sm text-ink-600">
          Review your verification status, feedback from the verification team and submitted documents.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Current status">
          <div className="rounded-2xl border border-surface-border bg-surface-base p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">
              Business verification
            </p>
            <div className="mt-3">
              <StatusBadge status={statusLabel(profile.status)} />
            </div>
            <p className="mt-4 text-sm leading-6 text-ink-600">
              {profile.status === VendorStatus.APPROVED
                ? "Your business is approved and can appear in the marketplace when it is active."
                : "Your business is not yet live in the marketplace. Verification must be approved first."}
            </p>
          </div>

          <div className="mt-6 border-t border-surface-border pt-6">
            <h2 className="text-sm font-semibold text-ink-900">Latest reviewer notes</h2>
            {latestVerification?.notes ? (
              <blockquote className="mt-3 rounded-xl border-l-4 border-brand-300 bg-brand-50/60 px-4 py-3 text-sm leading-6 text-ink-700">
                {latestVerification.notes}
              </blockquote>
            ) : (
              <p className="mt-2 text-sm leading-6 text-ink-500">
                No reviewer notes have been recorded yet.
              </p>
            )}
            {latestVerification?.reviewedAt ? (
              <p className="mt-3 text-xs text-ink-500">
                Reviewed {formatDateTime(latestVerification.reviewedAt)}
              </p>
            ) : null}
          </div>
        </Card>

        <Card title={guidance.title}>
          <ul className="space-y-4">
            {guidance.items.map((item) => (
              <li key={item} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"
                />
                <span className="text-sm leading-6 text-ink-700">{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7">
            <Button href="/vendor/profile" variant="secondary">
              Manage documents
            </Button>
          </div>
        </Card>
      </div>

      <Card title="Submitted documents" description={`${profile.documents.length} on file.`}>
        {profile.documents.length === 0 ? (
          <EmptyState
            title="No documents submitted"
            description="Add a document URL from the profile page to help us verify your business."
            action={
              <Button href="/vendor/profile" size="sm">
                Add document
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-surface-border/70">
            {profile.documents.map((document) => (
              <li
                key={document.id}
                className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-ink-900">{document.type}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Added {formatDateTime(document.createdAt)}
                  </p>
                </div>
                <a
                  href={document.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="max-w-full truncate text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 dg-focus-ring"
                >
                  {document.url}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
