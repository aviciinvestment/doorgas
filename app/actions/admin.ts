"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z, ZodError } from "zod";
import {
  assertSameOrigin,
  hashPassword,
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
import { toDecimal } from "@/lib/money";
import { canTransition } from "@/lib/order-status";
import { vendorShowcaseSchema } from "@/lib/validation";

type AdminState = ActionResult;

const GENERIC_ERROR = "Unable to complete the request. Please try again.";
const BAD_REQUEST = "Please correct the highlighted fields.";
const idSchema = z.string().cuid("Invalid identifier");

const reviewVendorSchema = z.object({
  vendorId: idSchema,
  decision: z.enum(["APPROVE", "REJECT", "SUSPEND"]),
  notes: z.string().trim().max(1000, "Notes must be 1000 characters or fewer").optional(),
});

const toggleVendorSchema = z.object({
  vendorId: idSchema,
  active: z.enum(["true", "false"]),
});

const adminVendorProfileSchema = vendorShowcaseSchema.extend({
  vendorId: idSchema,
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).optional(),
  active: z.enum(["true", "false"]).optional(),
  pricePerKg: z.coerce.number().nonnegative("Price must be non-negative").optional(),
});

const orderUpdateSchema = z.object({
  orderId: idSchema,
  target: z.enum(["CANCELLED", "REFUNDED"]),
  reason: z
    .string()
    .trim()
    .min(3, "A reason is required")
    .max(500, "Reason must be 500 characters or fewer"),
  refundReference: z
    .string()
    .trim()
    .min(6, "Enter the Paystack refund reference")
    .max(100, "Refund reference is too long")
    .optional(),
});

const complaintUpdateSchema = z.object({
  complaintId: idSchema,
  status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "REJECTED"]),
  notes: z.string().trim().max(2000, "Notes must be 2000 characters or fewer").optional(),
});

const deliveryPersonnelSchema = z.object({
  email: z.string().trim().email("Invalid email address"),
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long").optional(),
  phone: z.string().trim().min(7, "Phone number is too short").max(20, "Phone number is too long").optional(),
  password: z.string().min(8, "Temporary password must be at least 8 characters").optional(),
  confirmPassword: z.string().optional(),
  vehicleType: z.string().trim().max(50, "Vehicle type is too long").optional(),
  plateNumber: z.string().trim().max(30, "Plate number is too long").optional(),
});

const togglePersonnelSchema = z.object({
  personnelId: idSchema,
  active: z.enum(["true", "false"]),
});

function toInput(formData: FormData): Record<string, unknown> {
  const values: Record<string, unknown> = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue;
    const isPasswordField = key === "password" || key === "confirmPassword";
    const normalized = isPasswordField ? value : value.trim();
    if (!isPasswordField && normalized === "") continue;
    values[key] = normalized;
  }

  return values;
}

function zodFieldErrors(error: ZodError): FieldErrors {
  const errors: FieldErrors = {};
  const flattened = error.flatten().fieldErrors;

  for (const [key, messages] of Object.entries(flattened)) {
    if (Array.isArray(messages) && messages.length > 0) {
      errors[key] = messages;
    }
  }

  return errors;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function adminContext(): Promise<CurrentUser | null> {
  try {
    await assertSameOrigin();
    return await requireRole("ADMIN");
  } catch {
    return null;
  }
}

async function writeLog(
  tx: Prisma.TransactionClient,
  adminId: string,
  action: string,
  entity: string,
  entityId: string,
  metadata: Prisma.InputJsonValue,
): Promise<void> {
  await tx.adminActivityLog.create({
    data: { adminId, action, entity, entityId, metadata },
  });
}

async function notify(
  tx: Prisma.TransactionClient,
  userId: string,
  title: string,
  message: string,
  metadata: Prisma.InputJsonValue,
): Promise<void> {
  await tx.notification.create({
    data: { userId, type: "GENERAL", title, message, metadata },
  });
}

function success(message: string): AdminState {
  return { ...actionSuccess(), message };
}

export async function reviewVendorAction(
  _prevState: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const admin = await adminContext();
  if (!admin) return actionError(GENERIC_ERROR);

  const parsed = reviewVendorSchema.safeParse(toInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, zodFieldErrors(parsed.error));
  }

  const { vendorId, decision, notes } = parsed.data;

  try {
    const vendor = await prisma.vendorProfile.findUnique({
      where: { id: vendorId },
      select: {
        id: true,
        status: true,
        active: true,
        businessName: true,
        userId: true,
      },
    });

    if (!vendor) return actionError("Vendor not found.");

    const nextStatus =
      decision === "APPROVE"
        ? "APPROVED"
        : decision === "REJECT"
          ? "REJECTED"
          : "SUSPENDED";
    const nextActive = decision === "APPROVE";
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      await tx.vendorVerification.create({
        data: {
          vendorId,
          status: nextStatus,
          notes: notes ?? null,
          reviewedBy: admin.id,
          reviewedAt: now,
        },
      });

      await tx.vendorProfile.update({
        where: { id: vendorId },
        data: { status: nextStatus, active: nextActive },
      });

      await writeLog(
        tx,
        admin.id,
        `VENDOR_${decision}`,
        "VendorProfile",
        vendorId,
        {
          decision,
          previousStatus: vendor.status,
          previousActive: vendor.active,
          nextStatus,
          nextActive,
        },
      );

      await notify(
        tx,
        vendor.userId,
        `Business ${decision.toLowerCase()}`,
        `Your DoorGas business "${vendor.businessName}" has been ${decision.toLowerCase()}.`,
        { vendorId, status: nextStatus },
      );
    });

    revalidatePath("/admin");
    revalidatePath("/admin/vendors");
    revalidatePath("/");

    return success(`Vendor ${decision.toLowerCase()}.`);
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function toggleVendorActiveAction(formData: FormData): Promise<AdminState> {
  const admin = await adminContext();
  if (!admin) return actionError(GENERIC_ERROR);

  const parsed = toggleVendorSchema.safeParse(toInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, zodFieldErrors(parsed.error));
  }

  const { vendorId, active } = parsed.data;
  const nextActive = active === "true";

  try {
    const vendor = await prisma.vendorProfile.findUnique({
      where: { id: vendorId },
      select: {
        id: true,
        status: true,
        active: true,
        businessName: true,
        userId: true,
      },
    });

    if (!vendor) return actionError("Vendor not found.");
    if (vendor.active === nextActive && (nextActive || vendor.status !== "SUSPENDED")) {
      return actionError("Vendor availability is already up to date.");
    }

    const reinstating = nextActive && vendor.status !== "APPROVED";
    const nextStatus = reinstating ? "APPROVED" : vendor.status;
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      if (reinstating) {
        await tx.vendorVerification.create({
          data: {
            vendorId,
            status: "APPROVED",
            notes: "Reinstated by administrator",
            reviewedBy: admin.id,
            reviewedAt: now,
          },
        });
      }

      await tx.vendorProfile.update({
        where: { id: vendorId },
        data: { active: nextActive, status: nextStatus },
      });

      await writeLog(
        tx,
        admin.id,
        nextActive ? "VENDOR_REINSTATED" : "VENDOR_DEACTIVATED",
        "VendorProfile",
        vendorId,
        {
          previousActive: vendor.active,
          nextActive,
          previousStatus: vendor.status,
          nextStatus,
        },
      );

      await notify(
        tx,
        vendor.userId,
        nextActive ? "Business reinstated" : "Business availability changed",
        nextActive
          ? `Your DoorGas business "${vendor.businessName}" is active again.`
          : `Your DoorGas business "${vendor.businessName}" is no longer accepting orders.`,
        { vendorId, active: nextActive, status: nextStatus },
      );
    });

    revalidatePath("/admin");
    revalidatePath("/admin/vendors");
    revalidatePath("/");

    return success(nextActive ? "Vendor reinstated." : "Vendor deactivated.");
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function updateVendorProfileAdminAction(
  _prevState: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const admin = await adminContext();
  if (!admin) return actionError(GENERIC_ERROR);

  const parsed = adminVendorProfileSchema.safeParse(toInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, zodFieldErrors(parsed.error));
  }

  const data = parsed.data;
  const nextActive = data.active === undefined ? undefined : data.active === "true";
  const nextPrice = data.pricePerKg === undefined ? undefined : toDecimal(data.pricePerKg);

  try {
    const vendor = await prisma.vendorProfile.findUnique({
      where: { id: data.vendorId },
      select: { userId: true, businessName: true },
    });
    if (!vendor) return actionError("Vendor not found.");

    await prisma.$transaction(async (tx) => {
      await tx.vendorProfile.update({
        where: { id: data.vendorId },
        data: {
          businessName: data.businessName,
          description: data.description ?? null,
          frontageImageUrl: data.frontageImageUrl ?? null,
          phone: data.phone ?? null,
          openingHours: data.openingHours ?? null,
          serviceAreas: data.serviceAreas ?? null,
          location: data.location,
          status: data.status,
          active: nextActive,
          pricePerKg: nextPrice,
        },
      });

      await writeLog(tx, admin.id, "VENDOR_PROFILE_UPDATED", "VendorProfile", data.vendorId, {
        businessName: data.businessName,
        description: data.description ?? null,
        frontageImageUrl: data.frontageImageUrl ?? null,
        phone: data.phone ?? null,
        openingHours: data.openingHours ?? null,
        serviceAreas: data.serviceAreas ?? null,
        location: data.location,
        status: data.status ?? null,
        active: nextActive ?? null,
        pricePerKg: data.pricePerKg ?? null,
      });

      await notify(
        tx,
        vendor.userId,
        "Business profile updated",
        `DoorGas updated the public details for "${data.businessName}".`,
        { vendorId: data.vendorId },
      );
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/vendors");
    revalidatePath(`/admin/vendors/${data.vendorId}`);
    revalidatePath("/customer/vendors");
    revalidatePath("/customer/vendors/[id]");
    return success("Vendor profile updated.");
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function updateOrderAdminAction(
  _prevState: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const admin = await adminContext();
  if (!admin) return actionError(GENERIC_ERROR);

  const parsed = orderUpdateSchema.safeParse(toInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, zodFieldErrors(parsed.error));
  }

  const { orderId, target, reason, refundReference } = parsed.data;

  if (target === "REFUNDED" && !refundReference) {
    return actionError(BAD_REQUEST, {
      refundReference: ["Enter the Paystack refund reference."],
    });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        reference: true,
        status: true,
        customerId: true,
        vendorId: true,
        payment: {
          select: { id: true, reference: true, status: true },
        },
      },
    });

    if (!order) return actionError("Order not found.");
    if (!canTransition(order.status, target, "ADMIN")) {
      return actionError("That order status change is not permitted.");
    }

    if (target === "REFUNDED") {
      if (!order.payment) {
        return actionError("This order has no payment record to refund.");
      }
      if (order.payment.status !== "SUCCESS") {
        return actionError("Only verified successful payments can be refunded.");
      }
    } else if (order.payment?.status === "SUCCESS") {
      return actionError("Refund the verified payment before cancelling this order.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: target },
      });

      if (target === "REFUNDED" && order.payment) {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: { status: "REFUNDED" },
        });
      }

      await writeLog(
        tx,
        admin.id,
        target === "REFUNDED" ? "ORDER_REFUNDED" : "ORDER_CANCELLED",
        "Order",
        orderId,
        {
          orderReference: order.reference,
          previousStatus: order.status,
          nextStatus: target,
          reason,
          paymentReference: order.payment?.reference ?? null,
          refundReference: refundReference ?? null,
        },
      );

      const notificationMetadata = {
        orderId,
        orderReference: order.reference,
        status: target,
      };

      await notify(
        tx,
        order.customerId,
        target === "REFUNDED" ? "Order refunded" : "Order cancelled",
        `Order ${order.reference} has been ${target.toLowerCase()}.`,
        notificationMetadata,
      );

      await notify(
        tx,
        order.vendorId,
        target === "REFUNDED" ? "Order refunded" : "Order cancelled",
        `Order ${order.reference} has been ${target.toLowerCase()}.`,
        notificationMetadata,
      );
    });

    revalidatePath("/admin");
    revalidatePath("/admin/orders");

    return success(target === "REFUNDED" ? "Refund recorded." : "Order cancelled.");
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function updateComplaintAction(
  _prevState: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const admin = await adminContext();
  if (!admin) return actionError(GENERIC_ERROR);

  const parsed = complaintUpdateSchema.safeParse(toInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, zodFieldErrors(parsed.error));
  }

  const { complaintId, status, notes } = parsed.data;

  if ((status === "RESOLVED" || status === "REJECTED") && !notes) {
    return actionError(BAD_REQUEST, {
      notes: ["Add admin notes before resolving or rejecting a complaint."],
    });
  }

  try {
    const complaint = await prisma.complaint.findUnique({
      where: { id: complaintId },
      select: {
        id: true,
        subject: true,
        status: true,
        userId: true,
      },
    });

    if (!complaint) return actionError("Complaint not found.");

    await prisma.$transaction(async (tx) => {
      await tx.complaint.update({
        where: { id: complaintId },
        data: { status, resolution: notes ?? null },
      });

      await writeLog(
        tx,
        admin.id,
        "COMPLAINT_STATUS_UPDATED",
        "Complaint",
        complaintId,
        {
          previousStatus: complaint.status,
          nextStatus: status,
          subject: complaint.subject,
          hasNotes: Boolean(notes),
        },
      );

      await notify(
        tx,
        complaint.userId,
        `Complaint ${status.toLowerCase()}`,
        `Your complaint "${complaint.subject}" is now ${status.toLowerCase()}.`,
        { complaintId, status },
      );
    });

    revalidatePath("/admin");
    revalidatePath("/admin/complaints");

    return success("Complaint updated.");
  } catch {
    return actionError(GENERIC_ERROR);
  }
}

export async function createDeliveryPersonnelAction(
  _prevState: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const admin = await adminContext();
  if (!admin) return actionError(GENERIC_ERROR);

  const parsed = deliveryPersonnelSchema.safeParse(toInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, zodFieldErrors(parsed.error));
  }

  const data = parsed.data;
  const email = data.email.toLowerCase();

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, email: true },
    });

    if (existingUser && existingUser.role !== "DELIVERY") {
      return actionError("That email belongs to a non-delivery account.", {
        email: ["Use a user with the DELIVERY role or a new email address."],
      });
    }

    if (existingUser) {
      const existingPersonnel = await prisma.deliveryPersonnel.findUnique({
        where: { userId: existingUser.id },
        select: { id: true },
      });
      if (existingPersonnel) {
        return actionError("That user is already delivery personnel.", {
          email: ["That user is already in the delivery personnel list."],
        });
      }
    }

    if (!existingUser && !data.password) {
      return actionError(BAD_REQUEST, {
        password: ["A temporary password is required for a new user."],
      });
    }

    if (!existingUser && data.password !== data.confirmPassword) {
      return actionError(BAD_REQUEST, {
        confirmPassword: ["Passwords do not match."],
      });
    }

    const passwordHash = existingUser ? null : await hashPassword(data.password as string);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      let userId = existingUser?.id;

      if (!userId) {
        const user = await tx.user.create({
          data: {
            email,
            passwordHash: passwordHash as string,
            role: "DELIVERY",
            name: data.name,
            phone: data.phone,
          },
          select: { id: true },
        });
        userId = user.id;
      }

      const personnel = await tx.deliveryPersonnel.create({
        data: {
          userId,
          vehicleType: data.vehicleType,
          plateNumber: data.plateNumber,
          active: true,
        },
        select: { id: true },
      });

      await writeLog(
        tx,
        admin.id,
        existingUser ? "DELIVERY_PERSONNEL_LINKED" : "DELIVERY_PERSONNEL_CREATED",
        "DeliveryPersonnel",
        personnel.id,
        {
          email,
          createdUser: !existingUser,
          vehicleType: data.vehicleType ?? null,
          plateNumber: data.plateNumber ?? null,
          assignedAt: now.toISOString(),
        },
      );

      await notify(
        tx,
        userId,
        "Delivery personnel account ready",
        "Your DoorGas delivery personnel account is active. Sign in with your credentials.",
        { personnelId: personnel.id, active: true },
      );
    });

    revalidatePath("/admin");
    revalidatePath("/admin/delivery-personnel");

    return success(
      existingUser ? "Existing user added as delivery personnel." : "Delivery personnel account created.",
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return actionError("That email or account is already registered.", {
        email: ["That email is already registered."],
      });
    }
    return actionError(GENERIC_ERROR);
  }
}

export async function toggleDeliveryPersonnelAction(
  formData: FormData,
): Promise<AdminState> {
  const admin = await adminContext();
  if (!admin) return actionError(GENERIC_ERROR);

  const parsed = togglePersonnelSchema.safeParse(toInput(formData));
  if (!parsed.success) {
    return actionError(BAD_REQUEST, zodFieldErrors(parsed.error));
  }

  const { personnelId, active } = parsed.data;
  const nextActive = active === "true";

  try {
    const personnel = await prisma.deliveryPersonnel.findUnique({
      where: { id: personnelId },
      select: {
        id: true,
        active: true,
        userId: true,
      },
    });

    if (!personnel) return actionError("Delivery personnel not found.");
    if (personnel.active === nextActive) {
      return actionError("Delivery status is already up to date.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.deliveryPersonnel.update({
        where: { id: personnelId },
        data: { active: nextActive },
      });

      await writeLog(
        tx,
        admin.id,
        nextActive ? "DELIVERY_PERSONNEL_ACTIVATED" : "DELIVERY_PERSONNEL_DEACTIVATED",
        "DeliveryPersonnel",
        personnelId,
        { previousActive: personnel.active, nextActive },
      );

      await notify(
        tx,
        personnel.userId,
        nextActive ? "Delivery access activated" : "Delivery access paused",
        nextActive
          ? "Your DoorGas delivery access is active again."
          : "Your DoorGas delivery access has been paused.",
        { personnelId, active: nextActive },
      );
    });

    revalidatePath("/admin");
    revalidatePath("/admin/delivery-personnel");

    return success(nextActive ? "Personnel activated." : "Personnel deactivated.");
  } catch {
    return actionError(GENERIC_ERROR);
  }
}
