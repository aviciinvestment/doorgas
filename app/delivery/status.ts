import { DeliveryStatus, OrderStatus } from "@prisma/client";
import { canTransition } from "@/lib/order-status";

export const DELIVERY_TARGET_STATUSES = [
  DeliveryStatus.ASSIGNED,
  DeliveryStatus.PREPARING,
  DeliveryStatus.OUT_FOR_DELIVERY,
  DeliveryStatus.DELIVERED,
] as const;

export function targetOrderStatus(status: DeliveryStatus): OrderStatus | null {
  switch (status) {
    case DeliveryStatus.PREPARING:
      return OrderStatus.PREPARING;
    case DeliveryStatus.OUT_FOR_DELIVERY:
      return OrderStatus.OUT_FOR_DELIVERY;
    case DeliveryStatus.DELIVERED:
      return OrderStatus.DELIVERED;
    default:
      return null;
  }
}

export function canAdvanceDelivery(
  current: { deliveryStatus: DeliveryStatus; orderStatus: OrderStatus },
  target: DeliveryStatus,
): boolean {
  if (target === current.deliveryStatus || target === DeliveryStatus.ASSIGNED) return false;

  if (target === DeliveryStatus.PREPARING) {
    return (
      current.deliveryStatus === DeliveryStatus.ASSIGNED &&
      canTransition(current.orderStatus, OrderStatus.PREPARING, "DELIVERY")
    );
  }

  if (target === DeliveryStatus.OUT_FOR_DELIVERY) {
    const deliveryStepAllowed =
      current.deliveryStatus === DeliveryStatus.ASSIGNED ||
      current.deliveryStatus === DeliveryStatus.PREPARING;
    const orderStepAllowed =
      current.orderStatus === OrderStatus.OUT_FOR_DELIVERY ||
      canTransition(current.orderStatus, OrderStatus.OUT_FOR_DELIVERY, "DELIVERY");
    return deliveryStepAllowed && orderStepAllowed;
  }

  if (target === DeliveryStatus.DELIVERED) {
    return (
      current.deliveryStatus === DeliveryStatus.OUT_FOR_DELIVERY &&
      canTransition(current.orderStatus, OrderStatus.DELIVERED, "DELIVERY")
    );
  }

  return false;
}
