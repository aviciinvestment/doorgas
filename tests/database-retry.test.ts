import assert from "node:assert/strict";
import test from "node:test";

import {
  isTransientDatabaseError,
  MAX_DATABASE_ATTEMPTS,
  retryDelayMs,
  withRetries,
} from "../lib/prisma-retry";

test("detects transient Prisma connection errors", () => {
  assert.equal(isTransientDatabaseError({ code: "P1001" }), true);
  assert.equal(
    isTransientDatabaseError(new Error("Can't reach database server at example:5432")),
    true,
  );
  assert.equal(isTransientDatabaseError({ code: "P2002" }), false);
  assert.equal(isTransientDatabaseError(new Error("Invalid input")), false);
  assert.equal(isTransientDatabaseError(null), false);
});

test("uses bounded exponential retry delays", () => {
  assert.equal(MAX_DATABASE_ATTEMPTS, 3);
  assert.equal(retryDelayMs(0), 250);
  assert.equal(retryDelayMs(1), 500);
  assert.equal(retryDelayMs(-2), 250);
});

test("retries transient failures and stops after the attempt limit", async () => {
  const transientError = () =>
    Object.assign(new Error("Can't reach database server"), { code: "P1001" });

  let attempts = 0;
  const recovered = await withRetries(async () => {
    attempts += 1;
    if (attempts < 2) throw transientError();
    return "ok";
  });
  assert.equal(recovered, "ok");
  assert.equal(attempts, 2);

  let failures = 0;
  await assert.rejects(
    withRetries(async () => {
      failures += 1;
      throw transientError();
    }),
  );
  assert.equal(failures, MAX_DATABASE_ATTEMPTS);
});
