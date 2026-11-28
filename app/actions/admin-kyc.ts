"use server";

import type { NotificationType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z, ZodError } from "zod";
import { assertSameOrigin, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  actionError,
  actionSuccess,
  type ActionResult,
  type FieldErrors,
} from "@/lib/http";
import { notifyUser } from "@/lib/notifications";
import {
  kycDelegate,
  ownerProfileIdFor,
  ownerUserIdFor,
  pickModelData,
  submissionStatus,
  type KycKind,
} from "@/app/kyc/_lib";

type State = ActionResult;

const GENERIC_ERROR = "Unable to complete the request. Please try again.";
const BAD_REQUEST = "Please correct the highlighted fields.";
const NOT_AUTHORIZED = "You are not authorised to perform this action.";

const reviewSchema = z.object({
  input: z.enum(["vendor", "courier"]),
  id: z.string().cuid("Invalid submission identifier"),
  decision: z.enum(["APPROVE", "REJECT"]),
  notes: z.string().trim().max(2000, "Notes must be 2000 characters or fewer").optional(),
});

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

function formValues(formData: FormData): Record<string, unknown> {
  const values: Record<string, unknown> = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue;
    const normalized = value.trim();
    if (normalized !== "") values[key] = normalized;
  }

  return values;
}

export async function reviewKycAction(
  _prevState: State,
  formData: FormData,
): Promise<State> {
  let admin;
  try {
    await assertSameOrigin();
    admin = await requireRole("ADMIN");
  } catch {
    return actionError(NOT_AUTHORIZED);
  }

  const parsed = reviewSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, fieldErrorsFrom(parsed.error));
  }

  const { input, id, decision, notes } = parsed.data;
  const kind: KycKind = input;

  if (decision === "REJECT" && !notes) {
    return actionError(BAD_REQUEST, {
      notes: ["Add review notes before rejecting a submission."],
    });
  }

  try {
    const submission = await kycDelegate(kind).findUnique({ where: { id } });
    if (!submission) return actionError("KYC submission not found.");

    const ownerId = await ownerUserIdFor(kind, submission);
    if (!ownerId) return actionError("Submission owner could not be identified.");

    const profileId = await ownerProfileIdFor(kind, submission);
    if (decision === "APPROVE" && !profileId) {
      return actionError("The applicant profile could not be identified.");
    }

    const previousStatus = submissionStatus(submission);
    const nextStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";
    const reviewedAt = new Date();

    const updateData = pickModelData(kind, {
      status: nextStatus,
      notes: notes ?? null,
      reviewedBy: admin.id,
      reviewedAt,
    });

    await prisma.$transaction(async (tx) => {
      await kycDelegate(kind, tx).update({ where: { id }, data: updateData });

      if (decision === "APPROVE" && profileId) {
        if (kind === "vendor") {
          await tx.vendorProfile.update({
            where: { id: profileId },
            data: { active: true },
          });
        } else {
          await tx.deliveryPersonnel.update({
            where: { id: profileId },
            data: { active: true },
          });
        }
      }

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: `KYC_${kind.toUpperCase()}_${decision}`,
          entity: kind === "vendor" ? "VendorKycSubmission" : "CourierKycSubmission",
          entityId: id,
          metadata: {
            kind,
            decision,
            previousStatus,
            nextStatus,
            hasNotes: Boolean(notes),
          },
        },
      });

      await notifyUser(
        ownerId,
        notificationType(decision === "APPROVE" ? "KYC_APPROVED" : "KYC_REJECTED"),
        decision === "APPROVE" ? "KYC approved" : "KYC rejected",
        decision === "APPROVE"
          ? "Your DoorGas KYC submission has been approved."
          : "Your DoorGas KYC submission needs attention. Review the notes and resubmit.",
        { kind, submissionId: id, status: nextStatus },
        tx,
      );
    });
  } catch {
    return actionError(GENERIC_ERROR);
  }

  revalidatePath("/kyc");
  revalidatePath("/admin/kyc");
  revalidatePath("/admin");
  if (kind === "vendor") revalidatePath("/vendor");
  if (kind === "courier") revalidatePath("/delivery");

  return {
    ...actionSuccess(),
    message:
      decision === "APPROVE"
        ? "KYC approved and access activated."
        : "KYC rejected. The applicant has been notified.",
  };
}
