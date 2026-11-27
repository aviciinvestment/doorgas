"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z, type ZodError } from "zod";
import { assertSameOrigin, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  actionError,
  actionSuccess,
  type ActionResult,
  type FieldErrors,
} from "@/lib/http";

type FormValues = Record<string, string>;
type UnknownRecord = Record<string, unknown>;

const GENERIC_ERROR = "Unable to complete the request. Please try again.";

const followSchema = z.object({
  vendorId: z.string().cuid("Invalid vendor."),
});

const addressSchema = z.object({
  label: z.string().trim().max(50, "Label is too long.").optional(),
  line1: z
    .string()
    .trim()
    .min(5, "Enter a complete street address.")
    .max(200, "Address is too long."),
  city: z.string().trim().min(2, "City is required.").max(100, "City is too long."),
  state: z.string().trim().min(2, "State is required.").max(100, "State is too long."),
});

const updateAddressSchema = addressSchema.extend({
  id: z.string().cuid("Invalid address."),
});

const deleteAddressSchema = z.object({
  id: z.string().cuid("Invalid address."),
});

const reviewSchema = z.object({
  orderId: z.string().cuid("Invalid order."),
  rating: z.coerce
    .number()
    .int("Choose a whole-star rating.")
    .min(1, "Rating must be at least 1.")
    .max(5, "Rating cannot exceed 5."),
  comment: z.string().trim().max(1000, "Comment is too long.").optional(),
});

const complaintSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters.")
    .max(150, "Subject is too long."),
  description: z
    .string()
    .trim()
    .min(10, "Please describe the issue in at least 10 characters.")
    .max(2000, "Description is too long."),
  orderId: z.string().cuid("Invalid order.").optional(),
});

function formValues(formData: FormData): FormValues {
  const values: FormValues = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && value.trim() !== "") {
      values[key] = value.trim();
    }
  }

  return values;
}

function toRecord(value: unknown): UnknownRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return value as UnknownRecord;
}

function zodFieldErrors(error: ZodError): FieldErrors {
  const result: FieldErrors = {};
  const flattened = error.flatten().fieldErrors;

  for (const [key, messages] of Object.entries(flattened)) {
    if (Array.isArray(messages) && messages.length > 0) {
      result[key] = messages;
    }
  }

  return result;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function revalidateCustomer(): void {
  revalidatePath("/customer", "layout");
}

export async function toggleFollowAction(
  formData: FormData,
): Promise<ActionResult<{ following: boolean }>> {
  try {
    await assertSameOrigin();
    const user = await requireRole("CUSTOMER");
    const parsed = followSchema.safeParse(formValues(formData));

    if (!parsed.success) {
      return actionError("Please select a valid vendor.", zodFieldErrors(parsed.error));
    }

    const vendor = await prisma.vendorProfile.findFirst({
      where: {
        id: parsed.data.vendorId,
        status: "APPROVED",
        active: true,
      },
      select: { id: true, userId: true },
    });

    if (!vendor) {
      return actionError("This vendor is not available.");
    }

    const existing = await prisma.follow.findUnique({
      where: {
        customerId_vendorId: {
          customerId: user.id,
          vendorId: vendor.userId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      revalidateCustomer();
      return actionSuccess({ following: false });
    }

    try {
      await prisma.follow.create({
        data: { customerId: user.id, vendorId: vendor.userId },
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
    }

    revalidateCustomer();
    return actionSuccess({ following: true });
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function createAddressAction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await assertSameOrigin();
    const user = await requireRole("CUSTOMER");
    const parsed = addressSchema.safeParse(formValues(formData));

    if (!parsed.success) {
      return actionError("Please correct the highlighted fields.", zodFieldErrors(parsed.error));
    }

    await prisma.address.create({
      data: {
        userId: user.id,
        label: parsed.data.label,
        line1: parsed.data.line1,
        city: parsed.data.city,
        state: parsed.data.state,
      },
    });

    revalidateCustomer();
    return { ...actionSuccess(), message: "Address saved." };
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function updateAddressAction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await assertSameOrigin();
    const user = await requireRole("CUSTOMER");
    const parsed = updateAddressSchema.safeParse(formValues(formData));

    if (!parsed.success) {
      return actionError("Please correct the highlighted fields.", zodFieldErrors(parsed.error));
    }

    const result = await prisma.address.updateMany({
      where: { id: parsed.data.id, userId: user.id },
      data: {
        label: parsed.data.label,
        line1: parsed.data.line1,
        city: parsed.data.city,
        state: parsed.data.state,
      },
    });

    if (result.count !== 1) {
      return actionError("Address not found.");
    }

    revalidateCustomer();
    return { ...actionSuccess(), message: "Address updated." };
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function deleteAddressAction(formData: FormData): Promise<ActionResult> {
  try {
    await assertSameOrigin();
    const user = await requireRole("CUSTOMER");
    const parsed = deleteAddressSchema.safeParse(formValues(formData));

    if (!parsed.success) {
      return actionError("Invalid address.", zodFieldErrors(parsed.error));
    }

    const result = await prisma.address.deleteMany({
      where: { id: parsed.data.id, userId: user.id },
    });

    if (result.count !== 1) {
      return actionError("Address not found.");
    }

    revalidateCustomer();
    return { ...actionSuccess(), message: "Address deleted." };
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function submitReviewAction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await assertSameOrigin();
    const user = await requireRole("CUSTOMER");
    const parsed = reviewSchema.safeParse(formValues(formData));

    if (!parsed.success) {
      return actionError("Please correct the highlighted fields.", zodFieldErrors(parsed.error));
    }

    const order = await prisma.order.findFirst({
      where: {
        id: parsed.data.orderId,
        customerId: user.id,
        status: "DELIVERED",
        review: null,
      },
      select: { id: true },
    });

    if (!order) {
      return actionError("Only delivered orders that have not been reviewed can be reviewed.");
    }

    try {
      await prisma.review.create({
        data: {
          orderId: order.id,
          customerId: user.id,
          rating: parsed.data.rating,
          comment: parsed.data.comment ?? null,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return actionError("You have already reviewed this order.");
      }
      throw error;
    }

    revalidateCustomer();
    return { ...actionSuccess(), message: "Thank you. Your review has been recorded." };
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function submitComplaintAction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await assertSameOrigin();
    const user = await requireRole("CUSTOMER");
    const parsed = complaintSchema.safeParse(formValues(formData));

    if (!parsed.success) {
      return actionError("Please correct the highlighted fields.", zodFieldErrors(parsed.error));
    }

    if (parsed.data.orderId) {
      const order = await prisma.order.findFirst({
        where: { id: parsed.data.orderId, customerId: user.id },
        select: { id: true },
      });

      if (!order) {
        return actionError("The selected order was not found.", {
          orderId: ["Choose one of your orders."],
        });
      }
    }

    await prisma.complaint.create({
      data: {
        userId: user.id,
        orderId: parsed.data.orderId ?? null,
        subject: parsed.data.subject,
        description: parsed.data.description,
      },
    });

    revalidateCustomer();
    return { ...actionSuccess(), message: "Your complaint has been submitted." };
  } catch {
    return actionError(GENERIC_ERROR);
  }
}
