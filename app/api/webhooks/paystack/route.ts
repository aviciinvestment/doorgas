import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { confirmVerifiedPayment } from "@/app/api/payments/confirm-verified";
import { prisma } from "@/lib/db";
import { verifyPayment, verifyWebhookSignature } from "@/lib/paystack";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return value as UnknownRecord;
}

function readString(record: UnknownRecord, key: string): string | null {
  const value = record[key];
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isSafeInteger(value)) return String(value);
  return null;
}

function readAmount(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) return null;
  return value;
}

function isDuplicateEvent(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function POST(request: Request) {
  const signature = request.headers.get("x-paystack-signature");
  if (!signature) {
    return NextResponse.json({ error: "MISSING_SIGNATURE" }, { status: 400 });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  try {
    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: "INVALID_SIGNATURE" }, { status: 400 });
    }
  } catch (error) {
    if (error instanceof Error && error.message === "PAYSTACK_SECRET_KEY_MISSING") {
      return NextResponse.json({ error: "PAYMENT_NOT_CONFIGURED" }, { status: 500 });
    }
    return NextResponse.json({ error: "INVALID_SIGNATURE" }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const event = asRecord(payload);
  const eventType = readString(event, "event");
  if (!eventType) {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  if (eventType !== "charge.success") {
    return NextResponse.json({ received: true, ignored: true }, { status: 200 });
  }

  const data = asRecord(event.data);
  const reference = readString(data, "reference");
  const eventAmount = readAmount(data.amount);
  const eventCurrency = readString(data, "currency");

  if (!reference || reference.length > 255 || eventAmount === null || !eventCurrency) {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const dataId = readString(data, "id");
  const eventId = (readString(event, "id") ??
    (dataId ? `${eventType}:${dataId}:${reference}` : null))?.slice(0, 255);
  if (!eventId) {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  let verification;
  try {
    verification = await verifyPayment(reference);
  } catch (error) {
    if (error instanceof Error && error.message === "PAYSTACK_SECRET_KEY_MISSING") {
      return NextResponse.json({ error: "PAYMENT_NOT_CONFIGURED" }, { status: 500 });
    }
    return NextResponse.json({ error: "VERIFICATION_UNAVAILABLE" }, { status: 500 });
  }

  const verifiedData = verification.data;
  const verifiedAmount = readAmount(verifiedData.amount);
  if (
    !verification.status ||
    verifiedData.status !== "success" ||
    verifiedData.reference !== reference ||
    verifiedData.currency.toUpperCase() !== eventCurrency.toUpperCase() ||
    verifiedAmount === null ||
    verifiedAmount !== eventAmount
  ) {
    return NextResponse.json({ received: true, ignored: true }, { status: 200 });
  }

  const payloadHash = createHash("sha256").update(rawBody).digest("hex");

  try {
    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          eventId,
          provider: "PAYSTACK",
          eventType,
          payload: {
            reference,
            amountKobo: eventAmount,
            currency: verifiedData.currency,
            payloadHash,
          },
        },
      });

      await confirmVerifiedPayment(
        {
          reference,
          amountKobo: verifiedData.amount,
          currency: verifiedData.currency,
        },
        tx,
      );
    });

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    if (isDuplicateEvent(error)) {
      return NextResponse.json({ received: true, duplicate: true }, { status: 200 });
    }
    if (error instanceof Error && error.message === "PAYMENT_ORDER_STATE_CONFLICT") {
      return NextResponse.json({ error: "ORDER_STATE_CONFLICT" }, { status: 409 });
    }
    return NextResponse.json({ error: "PROCESSING_FAILED" }, { status: 500 });
  }
}
