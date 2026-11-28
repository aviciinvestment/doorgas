import { redirect } from "next/navigation";
import { KycReviewTable, type KycReviewRow } from "@/components/admin/KycReviewTable";
import { Card } from "@/components/ui/Card";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  coordinatesLabel,
  documentLinks,
  kycDelegate,
  modelFieldNames,
  ownerUserIdFor,
  submittedAtLabel,
  type KycKind,
  type KycRecord,
} from "@/app/kyc/_lib";

export const dynamic = "force-dynamic";

const BASE_FIELDS = [
  "id",
  "status",
  "notes",
  "createdAt",
  "latitude",
  "longitude",
  "lat",
  "lng",
  "userId",
  "ownerId",
  "vendorId",
  "personnelId",
  "deliveryPersonnelId",
  "courierId",
];

function pendingFirst(a: KycRecord, b: KycRecord): number {
  const rank = (record: KycRecord) => (record.status === "PENDING" ? 0 : 1);
  const difference = rank(a) - rank(b);
  if (difference !== 0) return difference;

  const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
  const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
  return dateB - dateA;
}

async function loadRows(kind: KycKind): Promise<KycReviewRow[]> {
  const availableFields = modelFieldNames(kind);
  const knownFields = new Set(availableFields);
  const selectFields = [
    ...BASE_FIELDS,
    ...documentFieldsFor(kind),
  ].filter((field) => availableFields.length === 0 || knownFields.has(field));
  const select = Object.fromEntries(selectFields.map((field) => [field, true]));

  const records = await kycDelegate(kind).findMany({
    select,
    orderBy: availableFields.length === 0 || knownFields.has("createdAt")
      ? { createdAt: "desc" }
      : undefined,
    take: 100,
  });
  records.sort(pendingFirst);

  const emailCache = new Map<string, string>();

  return Promise.all(
    records.map(async (record) => {
      const ownerId = await ownerUserIdFor(kind, record);
      let ownerEmail = "Unknown owner";

      if (ownerId) {
        let email = emailCache.get(ownerId);
        if (!email) {
          const user = await prisma.user.findUnique({
            where: { id: ownerId },
            select: { email: true },
          });
          email = user?.email ?? "Unknown owner";
          emailCache.set(ownerId, email);
        }
        ownerEmail = email;
      }

      const notes = typeof record.notes === "string" ? record.notes : null;
      const status = typeof record.status === "string" ? record.status : "PENDING";

      return {
        id: typeof record.id === "string" ? record.id : "",
        status,
        ownerEmail,
        submittedAt: submittedAtLabel(record.createdAt),
        coordinates: coordinatesLabel(record),
        documents: documentLinks(kind, record),
        notes,
      };
    }),
  );
}

function documentFieldsFor(kind: KycKind): string[] {
  const fields = modelFieldNames(kind);
  if (fields.length === 0) {
    return kind === "vendor"
      ? ["cacCertificateUrl", "utilityBillUrl", "shopPhotoUrl"]
      : ["identityDocumentUrl", "driversLicenseUrl", "vehicleRegistrationUrl"];
  }

  return fields.filter((field) =>
    /url$/i.test(field) || /document|certificate|licen[cs]e|bill|photo/i.test(field),
  );
}

export default async function AdminKycPage() {
  try {
    await requireRole("ADMIN");
  } catch {
    redirect("/login?error=unauthorized");
  }

  const [vendorRows, courierRows] = await Promise.all([
    loadRows("vendor"),
    loadRows("courier"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Trust and compliance
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">
          KYC review
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Review vendor and courier identity documents. Approving KYC activates
          operational access; vendor marketplace approval remains a separate
          decision.
        </p>
      </div>

      <Card title="Review policy" description="How decisions affect accounts">
        <ul className="grid gap-3 text-sm leading-6 text-ink-700 sm:grid-cols-2">
          <li>Approval activates the vendor or courier account for operations.</li>
          <li>Vendor marketplace status is still approved separately in /admin/vendors.</li>
          <li>Rejections require notes and notify the applicant.</li>
          <li>Document links open in a new tab and are never logged.</li>
        </ul>
      </Card>

      <KycReviewTable
        kind="vendor"
        title="Vendor submissions"
        description={`${vendorRows.length} submission${vendorRows.length === 1 ? "" : "s"}`}
        rows={vendorRows}
      />
      <KycReviewTable
        kind="courier"
        title="Courier submissions"
        description={`${courierRows.length} submission${courierRows.length === 1 ? "" : "s"}`}
        rows={courierRows}
      />
    </div>
  );
}
