import { OrderStatus, Role } from "@prisma/client";

export const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: [OrderStatus.PAYMENT_CONFIRMED, OrderStatus.CANCELLED],
  PAYMENT_CONFIRMED: [OrderStatus.AWAITING_VENDOR_ACCEPTANCE, OrderStatus.CANCELLED, OrderStatus.REFUNDED],
  AWAITING_VENDOR_ACCEPTANCE: [OrderStatus.ACCEPTED, OrderStatus.REJECTED, OrderStatus.CANCELLED, OrderStatus.REFUNDED],
  ACCEPTED: [OrderStatus.PREPARING, OrderStatus.CANCELLED, OrderStatus.REFUNDED],
  REJECTED: [OrderStatus.REFUNDED],
  PREPARING: [OrderStatus.READY_FOR_DELIVERY, OrderStatus.CANCELLED, OrderStatus.REFUNDED],
  READY_FOR_DELIVERY: [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.CANCELLED, OrderStatus.REFUNDED],
  OUT_FOR_DELIVERY: [OrderStatus.DELIVERED, OrderStatus.REFUNDED],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

const ROLE_TRANSITIONS: Record<Role, Partial<Record<OrderStatus, readonly OrderStatus[]>>> = {
  CUSTOMER: {
    PENDING_PAYMENT: [OrderStatus.CANCELLED],
  },
  VENDOR: {
    AWAITING_VENDOR_ACCEPTANCE: [OrderStatus.ACCEPTED, OrderStatus.REJECTED],
    ACCEPTED: [OrderStatus.PREPARING],
    PREPARING: [OrderStatus.READY_FOR_DELIVERY],
  },
  DELIVERY: {
    READY_FOR_DELIVERY: [OrderStatus.OUT_FOR_DELIVERY],
    OUT_FOR_DELIVERY: [OrderStatus.DELIVERED],
  },
  ADMIN: {
    PENDING_PAYMENT: [OrderStatus.CANCELLED],
    PAYMENT_CONFIRMED: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
    AWAITING_VENDOR_ACCEPTANCE: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
    ACCEPTED: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
    REJECTED: [OrderStatus.REFUNDED],
    PREPARING: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
    READY_FOR_DELIVERY: [OrderStatus.CANCELLED, OrderStatus.REFUNDED],
    OUT_FOR_DELIVERY: [OrderStatus.REFUNDED],
  },
};

export function canTransition(from: OrderStatus, to: OrderStatus, actorRole: Role): boolean {
  if (from === to) return false;
  const allowed = ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) return false;
  const roleAllowed = ROLE_TRANSITIONS[actorRole]?.[from] ?? [];
  return roleAllowed.includes(to);
}
