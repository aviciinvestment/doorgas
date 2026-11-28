"use server";

import type { NotificationType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z, ZodError } from "zod";
import {
  assertSameOrigin,
  requireRole,
  type CurrentUser,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  actionError,
  actionSuccess,
  type ActionResult,
  type FieldErrors,
} from "@/lib/http";
import { notifyUser } from "@/lib/notifications";
import { uploadKycDocument } from "@/lib/upload";
import {
  adminEmail,
  hasApprovedCourierKyc,
  hasApprovedVendorKyc,
} from "@/lib/kyc";
import { courierKycSchema, vendorKycSchema } from "@/lib/validation";
import {
  COURIER_DOCUMENT_FIELDS,
  VENDOR_DOCUMENT_FIELDS,
  documentPublicIdCandidates,
  documentUrlCandidates,
} from "@/app/kyc/fields";
import {
  kycDelegate,
  pickModelData,
  submissionForUser,
  type KycKind,
  type KycRecord,
} from "@/app/kyc/_lib";

type State = ActionResult;

const GENERIC_ERROR = "Unable to complete the request. Please try again.";
const BAD_REQUEST = "Please correct the highlighted fields.";
const NOT_AUTHORIZED = "You are not authorised to perform this action.";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

class DocumentProblem extends Error {
  constructor(readonly fieldErrors: FieldErrors) {
    super("DOCUMENT_VALIDATION");
  }
}

function fieldErrorsFrom(error: ZodError): FieldErrors {
  const errors: FieldErrors = {};
  const flattened = error.flatten().fieldErrors;

  for (const [key, messages] of Object.entries(flattened)) {
    if (Array.isArray(messages) && messages.length > 0) {
      errors[key] = messages;
    }
  }

  return errors;
}

function notificationType(value: string): NotificationType {
  return value as unknown as NotificationType;
}

function coordinatesError(data: Record<string, unknown>): FieldErrors | null {
  if (
    typeof data.latitude === "number" &&
    Number.isFinite(data.latitude) &&
    typeof data.longitude === "number" &&
    Number.isFinite(data.longitude)
  ) {
    return null;
  }

  return {
    latitude: ["A precise latitude is required. Capture it or enter it manually."],
    longitude: ["A precise longitude is required. Capture it or enter it manually."],
  };
}

function textInput(formData: FormData): Record<string, unknown> {
  const values: Record<string, unknown> = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue;
    if (/url$/i.test(key) || /publicid$/i.test(key)) continue;
    const normalized = value.trim();
    if (normalized !== "") values[key] = normalized;
  }

  return values;
}

function bvnFileError(formData: FormData): FieldErrors | null {
  for (const [key, value] of formData.entries()) {
    if (key.toLowerCase().includes("bvn") && value instanceof File) {
      return {
        bvn: ["BVN must be entered as text. It cannot be uploaded as a file."],
      };
    }
  }
  return null;
}

function hasFile(files: Array<{ field: string }>, field: string): boolean {
  return files.some((entry) => entry.field === field);
}

async function collectDocuments(
  formData: FormData,
  folder: "vendor-kyc" | "courier-kyc",
  requiredFields: readonly string[],
): Promise<Record<string, unknown>> {
  const files: Array<{ field: string; file: File }> = [];
  const fieldErrors: FieldErrors = {};

  for (const [key, value] of formData.entries()) {
    if (!(value instanceof File)) continue;
    if (key.toLowerCase().includes("bvn")) {
      fieldErrors.bvn = ["BVN must be entered as text. It cannot be uploaded as a file."];
      continue;
    }
    if (value.size === 0 && value.name === "") continue;
    if (value.size > MAX_FILE_SIZE) {
      fieldErrors[key] = ["This file is too large. Upload a file under 5 MB."];
      continue;
    }
    files.push({ field: key, file: value });
  }

  for (const field of requiredFields) {
    if (!hasFile(files, field) && !fieldErrors[field]) {
      fieldErrors[field] = ["Upload this document."];
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new DocumentProblem(fieldErrors);
  }

  const data: Record<string, unknown> = {};

  for (const { field, file } of files) {
    const uploaded = await uploadKycDocument(file, folder);
    const url = uploaded?.url;

    if (typeof url !== "string" || url.trim() === "") {
      throw new Error("UPLOAD_FAILED");
    }

    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        throw new Error("INVALID_UPLOAD_URL");
      }
    } catch {
      throw new Error("INVALID_UPLOAD_URL");
    }

    for (const candidate of documentUrlCandidates(field)) {
      data[candidate] = url;
    }

    if (typeof uploaded.publicId === "string" && uploaded.publicId !== "") {
      for (const candidate of documentPublicIdCandidates(field)) {
        data[candidate] = uploaded.publicId;
      }
    }
  }

  return data;
}

async function kycUser(role: "VENDOR" | "DELIVERY"): Promise<CurrentUser> {
  await assertSameOrigin();
  return requireRole(role);
}

async function adminUserId(): Promise<string | null> {
  const email = await adminEmail();
  if (typeof email !== "string" || email.trim() === "") return null;

  const admin = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true },
  });

  return admin?.id ?? null;
}

async function saveSubmission(
  kind: KycKind,
  existingId: string | null,
  data: Record<string, unknown>,
  adminId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const delegate = kycDelegate(kind, tx);
    const saved = existingId
      ? await delegate.update({ where: { id: existingId }, data })
      : await delegate.create({ data });
    const savedId = typeof saved.id === "string" ? saved.id : existingId;

    await notifyUser(
      adminId,
      notificationType("KYC_SUBMITTED"),
      "New KYC submission",
      `A ${kind === "vendor" ? "vendor" : "courier"} has submitted KYC documents for review.`,
      { kind, submissionId: savedId },
      tx,
    );
  });
}

export async function submitVendorKycAction(
  _prevState: State,
  formData: FormData,
): Promise<State> {
  let user: CurrentUser;
  try {
    user = await kycUser("VENDOR");
  } catch {
    return actionError(NOT_AUTHORIZED);
  }

  const invalidBvn = bvnFileError(formData);
  if (invalidBvn) return actionError(BAD_REQUEST, invalidBvn);

  const parsed = vendorKycSchema.safeParse(textInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, fieldErrorsFrom(parsed.error));
  }

  const invalidCoordinates = coordinatesError(
    parsed.data as Record<string, unknown>,
  );
  if (invalidCoordinates) {
    return actionError(BAD_REQUEST, invalidCoordinates);
  }

  let profile;
  let existing;
  let adminId: string | null;
  try {
    profile = await prisma.vendorProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, businessName: true, location: true },
    });
    if (!profile) return actionError("Complete your vendor profile before submitting KYC.");

    if (await hasApprovedVendorKyc(profile.id)) {
      return actionError("Your KYC is already approved.");
    }

    existing = await submissionForUser("vendor", user.id, profile.id);

    adminId = await adminUserId();
    if (!adminId) {
      return actionError("The verification team is unavailable. Please try again later.");
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "UPLOAD_NOT_CONFIGURED") return actionError("Document upload is not configured. Please contact support.");
    return actionError("Could not load your KYC profile. Please refresh and try again.");
  }

  let documents: Record<string, unknown>;
  try {
    documents = await collectDocuments(formData, "vendor-kyc", [
      ...VENDOR_DOCUMENT_FIELDS,
    ]);
  } catch (error) {
    if (error instanceof DocumentProblem) {
      return actionError(BAD_REQUEST, error.fieldErrors);
    }
    const msg = error instanceof Error ? error.message : "";
    if (msg === "UPLOAD_NOT_CONFIGURED") return actionError("Document upload is not configured. Please contact support.");
    if (msg === "INVALID_DOCUMENT_TYPE") return actionError(BAD_REQUEST, { cacDocument: ["Upload a PDF or image (JPG, PNG, WebP)."] });
    if (msg === "DOCUMENT_TOO_LARGE") return actionError(BAD_REQUEST, { cacDocument: ["Each file must be under 5 MB."] });
    return actionError("Documents could not be uploaded. Check file type/size and try again.");
  }

  try {
    const submitted = parsed.data as Record<string, unknown>;
    const candidate: Record<string, unknown> = {
      ...submitted,
      ...documents,
      userId: user.id,
      ownerId: user.id,
      vendorId: profile.id,
      personnelId: profile.id,
      deliveryPersonnelId: profile.id,
      courierId: profile.id,
      businessName: submitted.businessName ?? profile.businessName,
      businessAddress:
        submitted.businessAddress ?? submitted.address ?? profile.location,
      location: submitted.location ?? profile.location,
      status: "PENDING",
      notes: null,
      reviewedBy: null,
      reviewedAt: null,
    };

    const data = pickModelData("vendor", candidate);
    const existingId = typeof existing?.id === "string" ? existing.id : null;

    await saveSubmission("vendor", existingId, data, adminId);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    console.error("Vendor KYC submit failed", msg);
    return actionError("KYC submission failed. Please check all required fields and documents, then try again.");
  }

  revalidatePath("/kyc");
  revalidatePath("/vendor");
  revalidatePath("/admin/kyc");
  return { ...actionSuccess(), message: "KYC submitted for review." };
}

export async function submitCourierKycAction(
  _prevState: State,
  formData: FormData,
): Promise<State> {
  let user: CurrentUser;
  try {
    user = await kycUser("DELIVERY");
  } catch {
    return actionError(NOT_AUTHORIZED);
  }

  const invalidBvn = bvnFileError(formData);
  if (invalidBvn) return actionError(BAD_REQUEST, invalidBvn);

  const parsed = courierKycSchema.safeParse(textInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, fieldErrorsFrom(parsed.error));
  }

  const invalidCoordinates = coordinatesError(
    parsed.data as Record<string, unknown>,
  );
  if (invalidCoordinates) {
    return actionError(BAD_REQUEST, invalidCoordinates);
  }

  let personnel;
  let existing;
  let adminId: string | null;
  try {
    personnel = await prisma.deliveryPersonnel.findUnique({
      where: { userId: user.id },
      select: { id: true, vehicleType: true, plateNumber: true },
    });
    if (!personnel) {
      return actionError("Complete your delivery profile before submitting KYC.");
    }

    if (await hasApprovedCourierKyc(personnel.id)) {
      return actionError("Your KYC is already approved.");
    }

    existing = await submissionForUser("courier", user.id, personnel.id);

    adminId = await adminUserId();
    if (!adminId) {
      return actionError("The verification team is unavailable. Please try again later.");
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "UPLOAD_NOT_CONFIGURED") return actionError("Document upload is not configured. Please contact support.");
    return actionError("Could not load your KYC profile. Please refresh and try again.");
  }

  let documents: Record<string, unknown>;
  try {
    documents = await collectDocuments(formData, "courier-kyc", [
      ...COURIER_DOCUMENT_FIELDS,
    ]);
  } catch (error) {
    if (error instanceof DocumentProblem) {
      return actionError(BAD_REQUEST, error.fieldErrors);
    }
    const msg = error instanceof Error ? error.message : "";
    if (msg === "UPLOAD_NOT_CONFIGURED") return actionError("Document upload is not configured. Please contact support.");
    if (msg === "INVALID_DOCUMENT_TYPE") return actionError(BAD_REQUEST, { idDocument: ["Upload a PDF or image (JPG, PNG, WebP)."] });
    if (msg === "DOCUMENT_TOO_LARGE") return actionError(BAD_REQUEST, { idDocument: ["Each file must be under 5 MB."] });
    return actionError("Documents could not be uploaded. Check file type/size and try again.");
  }

  try {
    const submitted = parsed.data as Record<string, unknown>;
    const candidate: Record<string, unknown> = {
      ...submitted,
      ...documents,
      userId: user.id,
      ownerId: user.id,
      vendorId: personnel.id,
      personnelId: personnel.id,
      deliveryPersonnelId: personnel.id,
      courierId: personnel.id,
      vehicleType: submitted.vehicleType ?? personnel.vehicleType,
      plateNumber:
        submitted.plateNumber ??
        submitted.vehiclePlateNumber ??
        personnel.plateNumber,
      status: "PENDING",
      notes: null,
      reviewedBy: null,
      reviewedAt: null,
    };

    const data = pickModelData("courier", candidate);
    const existingId = typeof existing?.id === "string" ? existing.id : null;

    await saveSubmission("courier", existingId, data, adminId);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    console.error("Courier KYC submit failed", msg);
    return actionError("KYC submission failed. Please check all required fields and documents, then try again.");
  }

  revalidatePath("/kyc");
  revalidatePath("/delivery");
  revalidatePath("/admin/kyc");
  return { ...actionSuccess(), message: "KYC submitted for review." };
}
