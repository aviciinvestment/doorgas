import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { toDecimal } from "@/lib/money";
import { notifyUser } from "@/lib/notifications";

export type VerifiedPaymentInput = {
  reference: string;
  amountKobo: Prisma.Decimal | string | number;
  currency: string;
};

export type ConfirmationOutcome = {
  status: "confirmed" | "already_confirmed" | "rejected";
  paidAt: Date | null;
};

const OPEN_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING_PAYMENT,
  OrderStatus.PAYMENT_CONFIRMED,
];

export async function confirmVerifiedPayment(
  input: VerifiedPaymentInput,
  client: Prisma.TransactionClient,
): Promise<ConfirmationOutcome> {
  const payment = await client.payment.findUnique({
    where: { reference: input.reference },
    select: {
      id: true,
      status: true,
      paidAt: true,
      order: {
        select: {
          id: true,
          reference: true,
          customerId: true,
          status: true,
          total: true,
        },
      },
    },
  });

  if (!payment || payment.order.reference !== input.reference) {
    return { status: "rejected", paidAt: null };
  }

  if (payment.status === PaymentStatus.SUCCESS) {
    return { status: "already_confirmed", paidAt: payment.paidAt };
  }

  if (payment.status !== PaymentStatus.PENDING) {
    return { status: "rejected", paidAt: null };
  }

  if (!OPEN_ORDER_STATUSES.includes(payment.order.status)) {
    return { status: "rejected", paidAt: null };
  }

  if (input.currency.toUpperCase() !== "NGN") {
    return { status: "rejected", paidAt: null };
  }

  const expectedKobo = toDecimal(payment.order.total).mul(100).toDecimalPlaces(0);
  const receivedKobo = toDecimal(input.amountKobo).toDecimalPlaces(0);
  if (!expectedKobo.eq(receivedKobo)) {
    return { status: "rejected", paidAt: null };
  }

  const now = new Date();
  const claimed = await client.payment.updateMany({
    where: { id: payment.id, status: PaymentStatus.PENDING },
    data: { status: PaymentStatus.SUCCESS, paidAt: now },
  });

  if (claimed.count !== 1) {
    return { status: "already_confirmed", paidAt: payment.paidAt };
  }

  const orderUpdated = await client.order.updateMany({
    where: { id: payment.order.id, status: { in: OPEN_ORDER_STATUSES } },
    data: { status: OrderStatus.AWAITING_VENDOR_ACCEPTANCE },
  });

  if (orderUpdated.count !== 1) {
    throw new Error("PAYMENT_ORDER_STATE_CONFLICT");
  }

  await notifyUser(
    payment.order.customerId,
    "PAYMENT_CONFIRMATION",
    "Payment confirmed",
    `Your payment for order ${payment.order.reference} has been confirmed. Your vendor will review it shortly.`,
    {
      orderReference: payment.order.reference,
      amountKobo: expectedKobo.toNumber(),
      currency: "NGN",
    },
    client,
  );

  return { status: "confirmed", paidAt: now };
}
