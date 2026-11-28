import assert from "node:assert/strict";
import test from "node:test";

import {
  courierKycSchema,
  courierLocationSchema,
  locationCoordinatesSchema,
  verifyEmailSchema,
  vendorKycSchema,
} from "../lib/validation";

test("email verification requires exactly six digits", () => {
  assert.equal(
    verifyEmailSchema.safeParse({ email: "user@example.com", code: "012345" }).success,
    true,
  );
  assert.equal(
    verifyEmailSchema.safeParse({ email: "user@example.com", code: "12345" }).success,
    false,
  );
  assert.equal(
    verifyEmailSchema.safeParse({ email: "user@example.com", code: "abcdef" }).success,
    false,
  );
});

test("vendor KYC rejects invalid BVN and out-of-range coordinates", () => {
  const base = {
    businessName: "Chidi Gas",
    bvn: "12345678901",
    locationDescription: "Main market, Onitsha",
  };
  assert.equal(vendorKycSchema.safeParse(base).success, true);
  assert.equal(vendorKycSchema.safeParse({ ...base, bvn: "12345" }).success, false);
  assert.equal(
    vendorKycSchema.safeParse({ ...base, latitude: 120, longitude: 10 }).success,
    false,
  );
});

test("courier KYC requires vehicle details and valid document URLs", () => {
  const base = {
    bvn: "12345678901",
    vehicleType: "Tricycle",
    plateNumber: "AB123CD",
    locationDescription: "Ose Okwodu road, Onitsha",
  };
  assert.equal(courierKycSchema.safeParse(base).success, true);
  assert.equal(courierKycSchema.safeParse({ ...base, plateNumber: "" }).success, false);
  assert.equal(
    courierKycSchema.safeParse({ ...base, vehicleRegistrationUrl: "not-a-url" }).success,
    false,
  );
});

test("location discovery requires coordinates in range", () => {
  assert.equal(
    locationCoordinatesSchema.safeParse({ latitude: 6.14, longitude: 6.82 }).success,
    true,
  );
  assert.equal(
    locationCoordinatesSchema.safeParse({ latitude: 91, longitude: 6.82 }).success,
    false,
  );
});

test("courier location updates require a valid order id and coordinates", () => {
  const orderId = "cabcdefghijklmnopqrstuvwx";
  assert.equal(
    courierLocationSchema.safeParse({ latitude: 6.14, longitude: 6.82, orderId }).success,
    true,
  );
  assert.equal(
    courierLocationSchema.safeParse({ latitude: 6.14, longitude: 6.82, orderId: "invalid" })
      .success,
    false,
  );
});
