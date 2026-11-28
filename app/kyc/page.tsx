import { redirect } from "next/navigation";
import { CourierKycForm } from "@/components/kyc/CourierKycForm";
import { VendorKycForm } from "@/components/kyc/VendorKycForm";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasApprovedCourierKyc, hasApprovedVendorKyc } from "@/lib/kyc";
import {
  coordinateValues,
  submissionForUser,
  submissionNotes,
  submissionStatus,
} from "@/app/kyc/_lib";

export const dynamic = "force-dynamic";

async function currentUser(): Promise<CurrentUser> {
  try {
    return await requireUser();
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED" || message === "FORBIDDEN") {
      redirect("/login?error=unauthorized");
    }
    throw error;
  }
}

function StatusNotice({
  status,
  notes,
}: {
  status: string | null;
  notes: string | null;
}) {
  if (!status) return null;

  return (
    <div
      role="status"
      className="space-y-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-ink-800">
          Current KYC status
        </span>
        <Badge tone={status === "REJECTED" ? "danger" : "warning"}>{status}</Badge>
      </div>
      <p className="text-sm leading-6 text-ink-700">
        {status === "PENDING"
          ? "Your submission is awaiting review. You may resubmit if you need to correct or replace documents."
          : "Your submission was rejected. Review the notes below, correct the issues and resubmit."}
      </p>
      {status === "REJECTED" && notes ? (
        <blockquote className="rounded-xl border-l-4 border-danger bg-white/80 px-4 py-3 text-sm leading-6 text-ink-700">
          {notes}
        </blockquote>
      ) : null}
    </div>
  );
}

export default async function KycPage() {
  const user = await currentUser();

  if (user.role !== "VENDOR" && user.role !== "DELIVERY") {
    redirect("/");
  }

  if (user.role === "VENDOR") {
    const profile = await prisma.vendorProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, businessName: true },
    });
    if (!profile) redirect("/vendor");

    if (await hasApprovedVendorKyc(profile.id)) redirect("/vendor");

    const submission = await submissionForUser("vendor", user.id, profile.id);
    const status = submissionStatus(submission);

    const coordinates = coordinateValues(submission);

    return (
      <main className="min-h-screen bg-surface-sunken px-4 py-10 text-ink-900 sm:px-6 lg:py-16">
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <header>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
              Vendor verification
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Submit your KYC
            </h1>
            <p className="mt-2 text-sm leading-6 text-ink-600">
              Provide your business identity details, documents and precise
              operating location so our verification team can review your account.
            </p>
          </header>

          <StatusNotice status={status} notes={submissionNotes(submission)} />

          <Card
            title="Vendor KYC details"
            description="All fields marked with an asterisk are required."
          >
            <VendorKycForm
              status={status}
              initialLatitude={coordinates.latitude}
              initialLongitude={coordinates.longitude}
              defaultBusinessName={profile.businessName}
            />
          </Card>
        </div>
      </main>
    );
  }

  const personnel = await prisma.deliveryPersonnel.findUnique({
    where: { userId: user.id },
    select: { id: true, vehicleType: true, plateNumber: true },
  });
  if (!personnel) redirect("/delivery");

  if (await hasApprovedCourierKyc(personnel.id)) redirect("/delivery");

  const submission = await submissionForUser("courier", user.id, personnel.id);
  const status = submissionStatus(submission);

  const coordinates = coordinateValues(submission);

  return (
    <main className="min-h-screen bg-surface-sunken px-4 py-10 text-ink-900 sm:px-6 lg:py-16">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
            Courier verification
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Submit your KYC
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-600">
            Provide your identity, driving credentials, vehicle details and
            precise operating location for verification.
          </p>
        </header>

        <StatusNotice status={status} notes={submissionNotes(submission)} />

        <Card
          title="Courier KYC details"
          description="All fields marked with an asterisk are required."
        >
          <CourierKycForm
            status={status}
            initialLatitude={coordinates.latitude}
            initialLongitude={coordinates.longitude}
            defaultVehicleType={personnel.vehicleType ?? ""}
            defaultPlateNumber={personnel.plateNumber ?? ""}
          />
        </Card>
      </div>
    </main>
  );
}
