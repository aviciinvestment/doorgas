import { KycStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

export async function getVendorKyc(vendorId: string) {
  return prisma.vendorKycSubmission.findFirst({
    where: { vendorId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      vendorId: true,
      businessName: true,
      businessType: true,
      bvn: true,
      cacDocumentUrl: true,
      landCertificateUrl: true,
      locationDescription: true,
      latitude: true,
      longitude: true,
      details: true,
      status: true,
      notes: true,
      reviewedBy: true,
      reviewedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getCourierKyc(personnelId: string) {
  return prisma.courierKycSubmission.findFirst({
    where: { personnelId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      personnelId: true,
      bvn: true,
      idDocumentUrl: true,
      proofOfAddressUrl: true,
      vehicleRegistrationUrl: true,
      locationDescription: true,
      latitude: true,
      longitude: true,
      details: true,
      status: true,
      notes: true,
      reviewedBy: true,
      reviewedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function hasApprovedVendorKyc(vendorId: string): Promise<boolean> {
  const submission = await prisma.vendorKycSubmission.findFirst({
    where: { vendorId, status: KycStatus.APPROVED },
    select: { id: true },
  });
  return Boolean(submission);
}

export async function hasApprovedCourierKyc(
  personnelId: string,
): Promise<boolean> {
  const submission = await prisma.courierKycSubmission.findFirst({
    where: { personnelId, status: KycStatus.APPROVED },
    select: { id: true },
  });
  return Boolean(submission);
}

export function adminEmail(): string | null {
  const value = process.env.ADMIN_EMAIL;
  if (!value || !value.trim()) return null;
  return value.trim().toLowerCase();
}
