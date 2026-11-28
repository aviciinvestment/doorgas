import {
  formatDateTime,
  getVendorProfile,
  requireVendorUser,
  statusLabel,
} from "@/app/vendor/_lib";
import { VendorProfileNotice } from "@/components/vendor/VendorProfileNotice";
import { DocumentForm } from "@/components/vendor/DocumentForm";
import { ProfileForm } from "@/components/vendor/ProfileForm";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function VendorProfilePage() {
  const user = await requireVendorUser();
  if (!user.vendorProfileId) return null;

  const profile = await getVendorProfile(user.id);
  if (!profile) return <VendorProfileNotice />;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
            Business details
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Profile</h1>
          <p className="mt-2 text-sm text-ink-600">
            Keep your business information accurate so customers know who they are ordering from.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={statusLabel(profile.status)} />
          <Badge tone={profile.active ? "success" : "warning"} dot>
            {profile.active ? "Accepting orders" : "Orders paused"}
          </Badge>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card title="Business information" description="Customers see these details on your public profile.">
          <ProfileForm
            businessName={profile.businessName}
            description={profile.description ?? ""}
            frontageImageUrl={profile.frontageImageUrl ?? ""}
            phone={profile.phone ?? ""}
            openingHours={profile.openingHours ?? ""}
            serviceAreas={profile.serviceAreas ?? ""}
            location={profile.location}
            active={profile.active}
          />
        </Card>

        <Card
          title="Verification documents"
          description="Add secure links to your business and regulatory documents."
        >
          <DocumentForm />
        </Card>
      </div>

      <Card title="Submitted documents" description={`${profile.documents.length} on file.`}>
        {profile.documents.length === 0 ? (
          <EmptyState
            title="No documents yet"
            description="Add at least one document to help the verification team review your business."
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
