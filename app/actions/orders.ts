"use server";

import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z, type ZodError } from "zod";
import { assertSameOrigin, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  actionError,
  actionSuccess,
  type ActionResult,
  type FieldErrors,
} from "@/lib/http";
import { DELIVERY_FEE, calculateOrderTotals, formatNaira, toDecimal } from "@/lib/money";
import { orderSchema } from "@/lib/validation";

type AddressRecord = {
  label: string | null;
  line1: string;
  city: string;
  state: string;
};
type FormValues = Record<string, string>;
type UnknownRecord = Record<string, unknown>;

const GENERIC_ERROR = "Unable to complete the request. Please try again.";

const addressIdSchema = z.string().cuid("Choose a saved delivery address.");
const cancelSchema = z.object({
  reference: z.string().min(1).optional(),
  orderId: z.string().cuid().optional(),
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

function makeReference(date: Date): string {
  const day = date.toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `DG-${day}-${suffix}`;
}

function addressLabel(address: AddressRecord): string {
  const parts = [address.line1, address.city, address.state]
    .filter(Boolean)
    .join(", ");
  return address.label ? `${address.label}: ${parts}` : parts;
}

export async function placeOrderAction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  let user;
  try {
    await assertSameOrigin();
    user = await requireRole("CUSTOMER");
  } catch {
    return actionError(GENERIC_ERROR);
  }

  const values = formValues(formData);
  const inputRecord = toRecord(values);
  const parsed = orderSchema.safeParse({
    vendorId: inputRecord.vendorId,
    quantityKg: inputRecord.quantityKg,
    deliveryAddress: inputRecord.deliveryAddress,
    deliveryInstructions: inputRecord.deliveryInstructions,
  });
  const addressId = addressIdSchema.safeParse(inputRecord.addressId);
  const fieldErrors: FieldErrors = {};

  if (!parsed.success) Object.assign(fieldErrors, zodFieldErrors(parsed.error));
  if (!addressId.success) fieldErrors.addressId = ["Choose a saved delivery address."];

  if (!parsed.success || !addressId.success) {
    return actionError("Please correct the highlighted fields.", fieldErrors);
  }

  let vendor;
  let address;
  try {
    [vendor, address] = await Promise.all([
      prisma.vendorProfile.findFirst({
        where: {
          id: parsed.data.vendorId,
          status: "APPROVED",
          active: true,
        },
        select: {
          id: true,
          userId: true,
          businessName: true,
          pricePerKg: true,
        },
      }),
      prisma.address.findFirst({
        where: { id: addressId.data, userId: user.id },
        select: {
          id: true,
          label: true,
          line1: true,
          city: true,
          state: true,
        },
      }),
    ]);
  } catch {
    return actionError(GENERIC_ERROR);
  }

  if (!vendor) {
    return actionError("This vendor is not available for orders.");
  }
  if (!address) {
    return actionError("Choose one of your saved delivery addresses.", {
      addressId: ["Choose one of your saved delivery addresses."],
    });
  }

  let priceRecord;
  try {
    priceRecord = await prisma.vendorPrice.findFirst({
      where: { vendorId: vendor.id, effectiveAt: { lte: new Date() } },
      orderBy: [{ effectiveAt: "desc" }, { createdAt: "desc" }],
      select: { pricePerKg: true },
    });
  } catch {
    return actionError(GENERIC_ERROR);
  }

  const pricePerKg = priceRecord?.pricePerKg ?? vendor.pricePerKg;
  if (!pricePerKg) {
    return actionError("This vendor has no current price. Please try again later.");
  }

  const rawQuantity = typeof inputRecord.quantityKg === "string" ? inputRecord.quantityKg : "0";
  let quantityKg;
  let totals;
  try {
    quantityKg = toDecimal(rawQuantity);
    totals = calculateOrderTotals(pricePerKg, quantityKg);
  } catch {
    return actionError("Enter a quantity greater than zero.", {
      quantityKg: ["Enter a quantity greater than zero."],
    });
  }

  const deliveryAddress = addressLabel(address);
  const deliveryInstructions = parsed.data.deliveryInstructions?.trim() || null;
  let createdReference = "";

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reference = makeReference(new Date());

    try {
      const order = await prisma.$transaction(async (tx) => {
        const created = await tx.order.create({
          data: {
            reference,
            customerId: user.id,
            vendorId: vendor.userId,
            status: "PENDING_PAYMENT",
            quantityKg,
            pricePerKg,
            subtotal: totals.subtotal,
            deliveryFee: DELIVERY_FEE,
            total: totals.total,
            deliveryAddress,
            deliveryInstructions,
            items: {
              create: {
                description: "Cooking gas",
                quantityKg,
                unitPrice: pricePerKg,
                lineTotal: totals.subtotal,
              },
            },
            payment: {
              create: {
                reference,
                amount: totals.total,
                status: "PENDING",
              },
            },
          },
          select: { reference: true },
        });

        await tx.notification.create({
          data: {
            userId: user.id,
            type: "ORDER_CONFIRMATION",
            title: "Order placed",
            message: `Your DoorGas order ${reference} has been placed. Pay ${formatNaira(
              totals.total,
            )} to confirm it.`,
            metadata: { orderReference: reference },
          },
        });

        return created;
      });

      createdReference = order.reference;
      break;
    } catch (error) {
      if (isUniqueConstraintError(error)) continue;
      return actionError(GENERIC_ERROR);
    }
  }

  if (!createdReference) {
    return actionError(GENERIC_ERROR);
  }

  revalidatePath("/customer", "layout");
  redirect(`/pay/${createdReference}`);
}

export async function cancelOrderAction(formData: FormData): Promise<ActionResult> {
  try {
    await assertSameOrigin();
    const user = await requireRole("CUSTOMER");
    const parsed = cancelSchema.safeParse(formValues(formData));

    if (!parsed.success || (!parsed.data.orderId && !parsed.data.reference)) {
      return actionError("Invalid order.");
    }

    const order = await prisma.order.findFirst({
      where: {
        customerId: user.id,
        OR: [
          { id: parsed.data.orderId ?? "" },
          { reference: parsed.data.reference ?? "" },
        ],
      },
      select: { id: true, status: true },
    });

    if (!order) {
      return actionError("Order not found.");
    }
    if (order.status !== "PENDING_PAYMENT") {
      return actionError("Only orders awaiting payment can be cancelled.");
    }

    const result = await prisma.order.updateMany({
      where: { id: order.id, customerId: user.id, status: "PENDING_PAYMENT" },
      data: { status: "CANCELLED" },
    });

    if (result.count !== 1) {
      return actionError("This order can no longer be cancelled.");
    }

    revalidatePath("/customer", "layout");
    return { ...actionSuccess(), message: "Order cancelled." };
  } catch {
    return actionError(GENERIC_ERROR);
  }
}
