import assert from "node:assert/strict";
import test from "node:test";
import { OrderStatus, Role } from "@prisma/client";

import { canTransition } from "../lib/order-status";

test("customer can cancel an unpaid order but cannot accept it", () => {
  assert.equal(canTransition(OrderStatus.PENDING_PAYMENT, OrderStatus.CANCELLED, Role.CUSTOMER), true);
  assert.equal(
    canTransition(OrderStatus.PENDING_PAYMENT, OrderStatus.ACCEPTED, Role.CUSTOMER),
    false,
  );
});

test("vendor can accept and prepare a confirmed order", () => {
  assert.equal(
    canTransition(OrderStatus.AWAITING_VENDOR_ACCEPTANCE, OrderStatus.ACCEPTED, Role.VENDOR),
    true,
  );
  assert.equal(
    canTransition(OrderStatus.ACCEPTED, OrderStatus.PREPARING, Role.VENDOR),
    true,
  );
  assert.equal(
    canTransition(OrderStatus.AWAITING_VENDOR_ACCEPTANCE, OrderStatus.DELIVERED, Role.VENDOR),
    false,
  );
});

test("delivery personnel can move an order out for delivery and mark it delivered", () => {
  assert.equal(
    canTransition(OrderStatus.READY_FOR_DELIVERY, OrderStatus.OUT_FOR_DELIVERY, Role.DELIVERY),
    true,
  );
  assert.equal(
    canTransition(OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED, Role.DELIVERY),
    true,
  );
  assert.equal(
    canTransition(OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED, Role.CUSTOMER),
    false,
  );
});

test("terminal states have no transitions", () => {
  assert.equal(canTransition(OrderStatus.DELIVERED, OrderStatus.REFUNDED, Role.ADMIN), false);
  assert.equal(canTransition(OrderStatus.CANCELLED, OrderStatus.ACCEPTED, Role.ADMIN), false);
});
