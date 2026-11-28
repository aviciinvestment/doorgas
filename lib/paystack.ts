import { createHmac, timingSafeEqual } from "node:crypto";

export const PAYSTACK_BASE_URL =
  process.env.PAYSTACK_BASE_URL ?? "https://api.paystack.co";

export type PaystackInitializeInput = {
  reference: string;
  amountKobo: number;
  email: string;
  name?: string;
  callbackUrl?: string;
};

export type PaystackInitializeResult = {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
};

export type PaystackVerification = {
  status: boolean;
  data: {
    status: string;
    reference: string;
    amount: number;
    currency: string;
  };
};

export function getPaystackSecretKey(): string {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY_MISSING");
  }
  return secretKey;
}

function authorizationHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${getPaystackSecretKey()}`,
    "Content-Type": "application/json",
  };
}

export async function initializePayment(
  input: PaystackInitializeInput,
): Promise<PaystackInitializeResult> {
  if (!input.reference || input.reference.length > 255) {
    throw new Error("PAYSTACK_INVALID_REFERENCE");
  }
  if (!Number.isSafeInteger(input.amountKobo) || input.amountKobo <= 0) {
    throw new Error("PAYSTACK_INVALID_AMOUNT");
  }
  if (!input.email || !input.email.includes("@")) {
    throw new Error("PAYSTACK_INVALID_EMAIL");
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: authorizationHeaders(),
    cache: "no-store",
    body: JSON.stringify({
      reference: input.reference,
      amount: input.amountKobo,
      email: input.email,
      ...(input.name ? { name: input.name } : {}),
      ...(input.callbackUrl ? { callback_url: input.callbackUrl } : {}),
    }),
  });

  if (!response.ok) {
    throw new Error("PAYSTACK_INITIALIZE_FAILED");
  }

  const payload = (await response.json()) as {
    status?: boolean;
    data?: {
      authorization_url?: string;
      access_code?: string;
      reference?: string;
    };
  };

  if (
    payload.status !== true ||
    !payload.data?.authorization_url ||
    !payload.data.access_code ||
    payload.data.reference !== input.reference
  ) {
    throw new Error("PAYSTACK_INITIALIZE_FAILED");
  }

  return {
    authorizationUrl: payload.data.authorization_url,
    accessCode: payload.data.access_code,
    reference: payload.data.reference,
  };
}

export async function verifyPayment(reference: string): Promise<PaystackVerification> {
  if (!reference || reference.length > 255) {
    throw new Error("PAYSTACK_INVALID_REFERENCE");
  }

  const response = await fetch(
    `${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: authorizationHeaders(),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error("PAYSTACK_VERIFY_FAILED");
  }

  const payload = (await response.json()) as PaystackVerification;
  if (
    payload.status !== true ||
    typeof payload.data?.status !== "string" ||
    typeof payload.data.reference !== "string" ||
    typeof payload.data.amount !== "number" ||
    typeof payload.data.currency !== "string"
  ) {
    throw new Error("PAYSTACK_VERIFY_FAILED");
  }

  return payload;
}

export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null,
): boolean {
  if (!signature || !/^[a-f0-9]{128}$/i.test(signature)) return false;

  const expected = createHmac("sha512", getPaystackSecretKey())
    .update(rawBody, "utf8")
    .digest();
  const received = Buffer.from(signature, "hex");

  if (received.length !== expected.length) return false;
  return timingSafeEqual(received, expected);
}
