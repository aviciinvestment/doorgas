"use server";

import { OrderStatus, PaymentStatus } from "@prisma/client";
import { confirmVerifiedPayment } from "@/app/api/payments/confirm-verified";
import { assertSameOrigin, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { actionError, actionSuccess, type ActionResult } from "@/lib/http";
import { toDecimal } from "@/lib/money";
import {
  getPaystackSecretKey,
  initializePayment,
  verifyPayment,
} from "@/lib/paystack";

type PaymentData = {
  reference: string;
  authorizationUrl?: string;
  accessCode?: string;
  verified?: boolean;
};

type PaymentActionResult = ActionResult<PaymentData>;

const OPEN_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING_PAYMENT,
  OrderStatus.PAYMENT_CONFIRMED,
];
const GENERIC_ERROR = "Unable to complete the payment request. Please try again.";

function normalizeReference(value: string): string | null {
  if (typeof value !== "string") return null;
  const reference = value.trim();
  if (!reference || reference.length > 255) return null;
  return reference;
}

function callbackUrlFor(reference: string): string | undefined {
  const configured = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  if (!configured) return undefined;

  try {
    const base = new URL(configured);
    if (base.protocol !== "https:" && base.protocol !== "http:") return undefined;
    return `${base.origin}/pay/${encodeURIComponent(reference)}`;
  } catch {
    return undefined;
  }
}

function failureResult(error: unknown): PaymentActionResult {
  if (error instanceof Error) {
    if (error.message === "FORBIDDEN") return actionError("Request rejected.");
    if (error.message === "UNAUTHORIZED") return actionError("Sign in to continue.");
    if (error.message === "PAYSTACK_SECRET_KEY_MISSING") {
      return actionError("Payments are unavailable: PAYSTACK_SECRET_KEY is not configured.");
    }
    if (error.message === "PAYSTACK_INITIALIZE_FAILED") {
      return actionError("Paystack could not start this payment. Please try again.");
    }
    if (error.message === "PAYSTACK_VERIFY_FAILED") {
      return actionError("Paystack verification is unavailable. Please try again.");
    }
  }
  return actionError(GENERIC_ERROR);
}

async function loadOwnedPayment(referenceInput: string) {
  const reference = normalizeReference(referenceInput);
  if (!reference) return null;

  const user = await requireRole("CUSTOMER");
  const order = await prisma.order.findFirst({
    where: { reference, customerId: user.id },
    select: {
      id: true,
      reference: true,
      status: true,
      total: true,
      payment: {
        select: { id: true, status: true, paidAt: true },
      },
    },
  });

  if (!order) return null;
  return { user, order };
}

export async function initializePaymentAction(
  referenceInput: string,
): Promise<PaymentActionResult> {
  try {
    await assertSameOrigin();

    const owned = await loadOwnedPayment(referenceInput);
    if (!owned) return actionError("Order not found.");

    const { order, user } = owned;
    if (!order.payment) return actionError("No payment record exists for this order.");

    if (order.payment.status === PaymentStatus.SUCCESS) {
      return actionSuccess<PaymentData>({ reference: order.reference, verified: true });
    }
    if (order.payment.status !== PaymentStatus.PENDING) {
      return actionError("This payment can no longer be initialized.");
    }
    if (!OPEN_ORDER_STATUSES.includes(order.status)) {
      return actionError("This order cannot be paid in its current state.");
    }

    getPaystackSecretKey();
    const amountKobo = toDecimal(order.total).mul(100).toDecimalPlaces(0).toNumber();

    const initialized = await initializePayment({
      reference: order.reference,
      amountKobo,
      email: user.email,
      ...(user.name ? { name: user.name } : {}),
      ...(callbackUrlFor(order.reference) ? { callbackUrl: callbackUrlFor(order.reference) } : {}),
    });

    await prisma.payment.update({
      where: { orderId: order.id },
      data: {
        accessCode: initialized.accessCode,
        amount: toDecimal(order.total),
        status: PaymentStatus.PENDING,
      },
    });

    return actionSuccess<PaymentData>({
      reference: initialized.reference,
      authorizationUrl: initialized.authorizationUrl,
      accessCode: initialized.accessCode,
    });
  } catch (error) {
    return failureResult(error);
  }
}

export async function verifyPaymentAction(
  referenceInput: string,
): Promise<PaymentActionResult> {
  try {
    await assertSameOrigin();

    const owned = await loadOwnedPayment(referenceInput);
    if (!owned) return actionError("Order not found.");

    const { order } = owned;
    if (!order.payment) return actionError("No payment record exists for this order.");

    if (order.payment.status === PaymentStatus.SUCCESS) {
      return actionSuccess<PaymentData>({ reference: order.reference, verified: true });
    }
    if (order.payment.status !== PaymentStatus.PENDING) {
      return actionError("This payment can no longer be verified.");
    }
    if (!OPEN_ORDER_STATUSES.includes(order.status)) {
      return actionError("This order cannot be paid in its current state.");
    }

    const verification = await verifyPayment(order.reference);
    if (!verification.status || verification.data.status !== "success") {
      return actionError("Payment has not been confirmed yet.");
    }
    if (verification.data.reference !== order.reference) {
      return actionError("Payment details did not match this order.");
    }

    const outcome = await prisma.$transaction((tx) =>
      confirmVerifiedPayment(
        {
          reference: order.reference,
          amountKobo: verification.data.amount,
          currency: verification.data.currency,
        },
        tx,
      ),
    );

    if (outcome.status === "rejected") {
      return actionError("Payment details did not match this order.");
    }

    return actionSuccess<PaymentData>({ reference: order.reference, verified: true });
  } catch (error) {
    return failureResult(error);
  }
}
