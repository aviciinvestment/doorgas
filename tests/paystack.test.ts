import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import { verifyWebhookSignature } from "../lib/paystack";

process.env.PAYSTACK_SECRET_KEY = "test_secret_key";

function sign(body: string): string {
  return createHmac("sha512", "test_secret_key").update(body, "utf8").digest("hex");
}

test("accepts a correctly signed Paystack webhook body", () => {
  const body = '{"event":"charge.success"}';
  assert.equal(verifyWebhookSignature(body, sign(body)), true);
});

test("rejects tampered, missing and malformed signatures", () => {
  const body = '{"event":"charge.success"}';
  assert.equal(verifyWebhookSignature(body, sign(`${body} `)), false);
  assert.equal(verifyWebhookSignature(body, null), false);
  assert.equal(verifyWebhookSignature(body, "not-a-signature"), false);
});

test("requires a configured Paystack secret", () => {
  const previous = process.env.PAYSTACK_SECRET_KEY;
  delete process.env.PAYSTACK_SECRET_KEY;
  try {
    assert.throws(() => verifyWebhookSignature("{}", sign("{}")), /PAYSTACK_SECRET_KEY_MISSING/);
  } finally {
    process.env.PAYSTACK_SECRET_KEY = previous;
  }
});
