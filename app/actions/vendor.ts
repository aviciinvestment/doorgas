"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, OrderStatus, Role } from "@prisma/client";
import { z, ZodError } from "zod";
import { assertSameOrigin, requireRole, type CurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  actionError,
  actionSuccess,
  type ActionResult,
  type FieldErrors,
} from "@/lib/http";
import { sendOrderEmail } from "@/lib/mail";
import { getSiteSettings } from "@/lib/site-settings";
import { toDecimal } from "@/lib/money";
import { canTransition } from "@/lib/order-status";
import { priceSchema, vendorProfileSchema } from "@/lib/validation";

export type VendorActionState = ActionResult;

type UnknownRecord = Record<string, unknown>;

type VendorContextResult =
  | { ok: true; user: CurrentUser; profileId: string }
  | { ok: false; error: ActionResult<never> };

const GENERIC_ERROR = "Unable to complete the request. Please try again.";
const NOT_AUTHORIZED = "You are not authorised to perform this action.";
const MISSING_PROFILE = "Complete your vendor profile before continuing.";

const orderTargetSchema = z.object({
  orderId: z.string().trim().min(1, "Order ID is required."),
  nextStatus: z.enum([
    OrderStatus.ACCEPTED,
    OrderStatus.REJECTED,
    OrderStatus.PREPARING,
    OrderStatus.READY_FOR_DELIVERY,
  ]),
});

const vendorDocumentSchema = z
  .object({
    type: z
      .string()
      .trim()
      .min(2, "Document type is required.")
      .max(80, "Document type is too long."),
    url: z.string().trim().url("Enter a valid document URL."),
  })
  .refine(
    (value) => {
      try {
        const url = new URL(value.url);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    { path: ["url"], message: "Use an http or https URL." },
  );

function formToRecord(formData: FormData): UnknownRecord {
  return Object.fromEntries(formData.entries());
}

function fieldErrorsFrom(error: ZodError): FieldErrors {
  const result: FieldErrors = {};
  const flattened = error.flatten().fieldErrors;

  for (const [key, messages] of Object.entries(flattened)) {
    if (Array.isArray(messages) && messages.length > 0) {
      result[key] = messages;
    }
  }

  return result;
}

async function vendorContext(): Promise<VendorContextResult> {
  try {
    await assertSameOrigin();
    const user = await requireRole("VENDOR");
    if (!user.vendorProfileId) {
      return { ok: false, error: actionError(MISSING_PROFILE) };
    }
    return { ok: true, user, profileId: user.vendorProfileId };
  } catch {
    return { ok: false, error: actionError(NOT_AUTHORIZED) };
  }
}

async function findOwnedProfile(user: CurrentUser, profileId: string) {
  const profile = await prisma.vendorProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  return profile && profile.id === profileId ? profile : null;
}

function notificationFor(
  status: OrderStatus,
  reference: string,
): { type: NotificationType; title: string; message: string } | null {
  switch (status) {
    case OrderStatus.ACCEPTED:
      return {
        type: NotificationType.VENDOR_ACCEPTANCE,
        title: "Order accepted",
        message: `Your DoorGas order ${reference} has been accepted by the vendor.`,
      };
    case OrderStatus.REJECTED:
      return {
        type: NotificationType.VENDOR_REJECTION,
        title: "Order rejected",
        message: `Your DoorGas order ${reference} was rejected by the vendor. Contact support if you need help.`,
      };
    case OrderStatus.READY_FOR_DELIVERY:
      return {
        type: NotificationType.DELIVERY_PROGRESS,
        title: "Order ready for delivery",
        message: `Your DoorGas order ${reference} is ready for delivery.`,
      };
    default:
      return null;
  }
}

export async function updateVendorProfileAction(
  _prevState: VendorActionState,
  formData: FormData,
): Promise<VendorActionState> {
  const auth = await vendorContext();
  if (!auth.ok) return auth.error;

  const activeValue = formData.get("active");
  const optionalText = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() !== "" ? value : undefined;
  };
  const parsed = vendorProfileSchema.safeParse({
    businessName: formData.get("businessName"),
    location: formData.get("location"),
    description: optionalText("description"),
    frontageImageUrl: formData.get("frontageImageUrl"),
    phone: optionalText("phone"),
    openingHours: optionalText("openingHours"),
    serviceAreas: optionalText("serviceAreas"),
    active: activeValue === "on" || activeValue === "true",
  });

  if (!parsed.success) {
    return actionError("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));
  }

  try {
    const profile = await findOwnedProfile(auth.user, auth.profileId);
    if (!profile) return actionError(MISSING_PROFILE);

    await prisma.vendorProfile.update({
      where: { id: profile.id },
      data: {
        businessName: parsed.data.businessName,
        location: parsed.data.location,
        description: parsed.data.description ?? null,
        frontageImageUrl: parsed.data.frontageImageUrl ?? null,
        phone: parsed.data.phone ?? null,
        openingHours: parsed.data.openingHours ?? null,
        serviceAreas: parsed.data.serviceAreas ?? null,
        active: parsed.data.active ?? false,
      },
    });
  } catch {
    return actionError(GENERIC_ERROR);
  }

  revalidatePath("/");
  revalidatePath("/vendor");
  revalidatePath("/vendor/profile");
  revalidatePath("/customer/vendors");
  revalidatePath("/customer/vendors/[id]");
  return { ...actionSuccess(), message: "Profile updated." };
}

export async function setVendorPriceAction(
  _prevState: VendorActionState,
  formData: FormData,
): Promise<VendorActionState> {
  const auth = await vendorContext();
  if (!auth.ok) return auth.error;

  const rawPrice = formData.get("pricePerKg");
  if (typeof rawPrice !== "string" || rawPrice.trim() === "") {
    return actionError("Enter a price.", { pricePerKg: ["Price is required."] });
  }

  const parsed = priceSchema.safeParse({ pricePerKg: rawPrice });
  if (!parsed.success) {
    return actionError("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));
  }

  const price = toDecimal(parsed.data.pricePerKg.toString());

  try {
    const profile = await findOwnedProfile(auth.user, auth.profileId);
    if (!profile) return actionError(MISSING_PROFILE);

    await prisma.$transaction(async (tx) => {
      const effectiveAt = new Date();
      await tx.vendorProfile.update({
        where: { id: profile.id },
        data: { pricePerKg: price },
      });
      await tx.vendorPrice.create({
        data: {
          vendorId: profile.id,
          pricePerKg: price,
          active: true,
          effectiveAt,
        },
      });
    });
  } catch {
    return actionError(GENERIC_ERROR);
  }

  revalidatePath("/");
  revalidatePath("/vendor");
  revalidatePath("/vendor/prices");
  return { ...actionSuccess(), message: "Price updated." };
}

export async function addVendorDocumentAction(
  _prevState: VendorActionState,
  formData: FormData,
): Promise<VendorActionState> {
  const auth = await vendorContext();
  if (!auth.ok) return auth.error;

  const parsed = vendorDocumentSchema.safeParse(formToRecord(formData));
  if (!parsed.success) {
    return actionError("Please correct the highlighted fields.", fieldErrorsFrom(parsed.error));
  }

  try {
    const profile = await findOwnedProfile(auth.user, auth.profileId);
    if (!profile) return actionError(MISSING_PROFILE);

    await prisma.vendorDocument.create({
      data: {
        vendorId: profile.id,
        type: parsed.data.type,
        url: parsed.data.url,
      },
    });
  } catch {
    return actionError(GENERIC_ERROR);
  }

  revalidatePath("/vendor/profile");
  revalidatePath("/vendor/verification");
  return { ...actionSuccess(), message: "Document added for review." };
}

export async function advanceOrderAction(
  _prevState: VendorActionState,
  formData: FormData,
): Promise<VendorActionState> {
  const auth = await vendorContext();
  if (!auth.ok) return auth.error;

  const parsedTarget = orderTargetSchema.safeParse(formToRecord(formData));
  if (!parsedTarget.success) {
    return actionError("That order action is invalid.");
  }

  const { orderId, nextStatus } = parsedTarget.data;

  try {
    const profile = await findOwnedProfile(auth.user, auth.profileId);
    if (!profile) return actionError(MISSING_PROFILE);

    const order = await prisma.order.findFirst({
      where: { id: orderId, vendorId: auth.user.id },
      select: {
        id: true,
        status: true,
        reference: true,
        customerId: true,
      },
    });

    if (!order) return actionError("Order not found.");

    if (!canTransition(order.status, nextStatus, Role.VENDOR)) {
      return actionError("That status change is not allowed for this order.");
    }

    const notification = notificationFor(nextStatus, order.reference);

    await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: {
          id: order.id,
          vendorId: auth.user.id,
          status: order.status,
        },
        data: { status: nextStatus },
      });

      if (updated.count !== 1) {
        throw new Error("ORDER_CONFLICT");
      }

      if (notification) {
        await tx.notification.create({
          data: {
            userId: order.customerId,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            metadata: {
              orderId: order.id,
              reference: order.reference,
              status: nextStatus,
            },
          },
        });
      }
    });

    // Best-effort email on vendor acceptance: notify customer and dispatch/rider.
    if (nextStatus === OrderStatus.ACCEPTED) {
      try {
        const full = await prisma.order.findUnique({
          where: { id: order.id },
          select: {
            reference: true, deliveryAddress: true, total: true,
            customer: { select: { email: true, name: true, phone: true } },
            vendor: { select: { vendorProfile: { select: { businessName: true } } } },
            delivery: { select: { personnel: { select: { user: { select: { email: true, name: true } } } } } },
          },
        });
        if (full) {
          const base = (process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
          const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(full.deliveryAddress)}`;
          const recipients = new Set<string>();
          if (full.customer.email) recipients.add(full.customer.email.toLowerCase());
          let dispatch = process.env.DISPATCH_EMAIL?.trim().toLowerCase() || process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
          try { const s = await getSiteSettings(); dispatch = (s.dispatchEmail || s.supportEmail || dispatch).trim().toLowerCase(); } catch {}
          if (dispatch) recipients.add(dispatch);
          const riderEmail = full.delivery?.personnel?.user?.email?.toLowerCase();
          if (riderEmail) recipients.add(riderEmail);
          await Promise.allSettled([...recipients].map((to) => sendOrderEmail({
            to,
            subject: `DoorGas order ${full.reference} accepted`,
            heading: "Order accepted",
            intro: "The vendor has accepted this order. Delivery details are below.",
            orderReference: full.reference,
            customerName: full.customer.name,
            customerPhone: full.customer.phone,
            deliveryAddress: full.deliveryAddress,
            vendorName: full.vendor.vendorProfile?.businessName ?? null,
            mapUrl,
            trackingUrl: `${base}/customer/orders/${encodeURIComponent(full.reference)}`,
            total: String(full.total),
          })));
        }
      } catch (e) { console.error("Vendor acceptance email failed", e); }
    }
  } catch (error) {
    if (error instanceof Error && error.message === "ORDER_CONFLICT") {
      return actionError("This order changed while you were working. Refresh and try again.");
    }
    return actionError(GENERIC_ERROR);
  }

  revalidatePath("/vendor");
  revalidatePath("/vendor/orders");
  revalidatePath("/customer");
  revalidatePath("/customer/orders");
  return { ...actionSuccess(), message: "Order updated." };
}
