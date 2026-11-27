import { Prisma } from "@prisma/client";

export const DELIVERY_FEE = new Prisma.Decimal("1500.00");

type DecimalInput = Prisma.Decimal | string | number | bigint;

function toDecimalString(value: DecimalInput): string {
  if (value instanceof Prisma.Decimal) return value.toFixed(2);
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Invalid numeric value");
    return value.toString();
  }
  const trimmed = value.trim();
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error("Invalid decimal value");
  }
  return trimmed;
}

export function toDecimal(value: DecimalInput): Prisma.Decimal {
  return new Prisma.Decimal(toDecimalString(value));
}

export function formatNaira(value: DecimalInput): string {
  const amount = toDecimal(value).toFixed(2);
  const [whole, fraction] = amount.split(".");
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `NGN ${withCommas}.${fraction}`;
}

export function calculateOrderTotals(
  pricePerKg: DecimalInput,
  quantityKg: DecimalInput,
): { subtotal: Prisma.Decimal; total: Prisma.Decimal } {
  const price = toDecimal(pricePerKg);
  const quantity = toDecimal(quantityKg);
  if (price.lt(0) || quantity.lte(0)) {
    throw new Error("Invalid order pricing input");
  }
  const subtotal = price.mul(quantity).toDecimalPlaces(2);
  const total = subtotal.add(DELIVERY_FEE).toDecimalPlaces(2);
  return { subtotal, total };
}
