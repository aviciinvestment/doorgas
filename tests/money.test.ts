import assert from "node:assert/strict";
import test from "node:test";

import { calculateOrderTotals, formatNaira, toDecimal } from "../lib/money";

test("calculates subtotal and delivery fee using decimal arithmetic", () => {
  const { subtotal, total } = calculateOrderTotals("1200.50", "10");
  assert.equal(subtotal.toString(), "12005");
  assert.equal(total.toString(), "13505");
});

test("formats naira amounts with grouping and two decimals", () => {
  assert.equal(formatNaira("13500"), "NGN 13,500.00");
  assert.equal(formatNaira(toDecimal("999.9")), "NGN 999.90");
});

test("rejects invalid order pricing inputs", () => {
  assert.throws(() => calculateOrderTotals("1200", "0"));
  assert.throws(() => calculateOrderTotals("-1", "10"));
  assert.throws(() => toDecimal("12kg"));
});
