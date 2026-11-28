"use server";

import { DeliveryStatus, OrderStatus, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import type { ZodError } from "zod";
import {
  getActivePersonnelForVendor,
  getAllActivePersonnel,
} from "@/app/delivery/personnel";
import { canAdvanceDelivery, targetOrderStatus } from "@/app/delivery/status";
import { assertSameOrigin, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  actionError,
  actionSuccess,
  type ActionResult,
  type FieldErrors,
} from "@/lib/http";
import { notifyUser } from "@/lib/notifications";
import { canTransition } from "@/lib/order-status";
import { courierLocationSchema } from "@/lib/validation";

type DeliveryData = {
  orderId: string;
  deliveryStatus: DeliveryStatus;
  orderStatus: OrderStatus;
};

type DeliveryActionResult = ActionResult<DeliveryData>;

type CourierLocationData = {
  latitude: number;
  longitude: number;
  locationUpdatedAt: string;
};

type CourierLocationResult = ActionResult<CourierLocationData>;

const GENERIC_ERROR = "Unable to update delivery. Please try again.";

function readField(formData: FormData, name: string, maxLength = 200): string | null {
  const value = formData.get(name);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}

function failureResult<T>(error: unknown): ActionResult<T> {
  if (error instanceof Error) {
    if (error.message === "FORBIDDEN") return actionError("Request rejected.");
    if (error.message === "UNAUTHORIZED") return actionError("Sign in to continue.");
    if (error.message === "DELIVERY_ORDER_STATE_CONFLICT") {
      return actionError("The order changed while updating delivery. Please retry.");
    }
    if (error.message === "DELIVERY_ALREADY_ASSIGNED") {
      return actionError("This order already has a delivery assignment.");
    }
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  ) {
    return actionError("This order already has a delivery assignment.");
  }
  return actionError(GENERIC_ERROR);
}

function fieldErrorsFrom(error: ZodError): FieldErrors {
  const errors: FieldErrors = {};
  const flattened = error.flatten().fieldErrors;

  for (const [key, messages] of Object.entries(flattened)) {
    if (Array.isArray(messages) && messages.length > 0) {
      errors[key] = messages;
    }
  }

  return errors;
}

export async function assignDeliveryAction(
  _prevState: DeliveryActionResult,
  formData: FormData,
): Promise<DeliveryActionResult> {
  try {
    await assertSameOrigin();

    const user = await requireRole("VENDOR", "ADMIN");
    const orderId = readField(formData, "orderId");
    const personnelId = readField(formData, "personnelId");

    if (!orderId || !personnelId) {
      return actionError("Select an order and delivery personnel.");
    }

    const eligiblePersonnel =
      user.role === "ADMIN"
        ? await getAllActivePersonnel()
        : await getActivePersonnelForVendor(user.id);

    if (!eligiblePersonnel.some((person) => person.id === personnelId)) {
      return actionError("The selected delivery personnel is not available to you.");
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        reference: true,
        status: true,
        customerId: true,
        vendorId: true,
      },
    });

    if (!order || (user.role === "VENDOR" && order.vendorId !== user.id)) {
      return actionError("Order not found.");
    }
    if (order.status !== OrderStatus.READY_FOR_DELIVERY) {
      return actionError("Only orders ready for delivery can be assigned.");
    }
    if (!canTransition(order.status, OrderStatus.OUT_FOR_DELIVERY, "VENDOR")) {
      return actionError("This order cannot move to delivery from its current state.");
    }

    const assignedAt = new Date();
    const data = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: OrderStatus.READY_FOR_DELIVERY },
        data: { status: OrderStatus.OUT_FOR_DELIVERY },
      });
      if (updated.count !== 1) return null;

      await tx.delivery.create({
        data: {
          orderId: order.id,
          personnelId,
          status: DeliveryStatus.ASSIGNED,
          assignedAt,
        },
      });

      await notifyUser(
        order.customerId,
        "DELIVERY_ASSIGNMENT",
        "Delivery assigned",
        `A delivery person has been assigned to order ${order.reference}.`,
        { orderReference: order.reference, deliveryStatus: DeliveryStatus.ASSIGNED },
        tx,
      );

      return {
        orderId: order.id,
        deliveryStatus: DeliveryStatus.ASSIGNED,
        orderStatus: OrderStatus.OUT_FOR_DELIVERY,
      };
    });

    if (!data) return actionError("The order is no longer ready for delivery.");
    return actionSuccess<DeliveryData>(data);
  } catch (error) {
    return failureResult(error);
  }
}

export async function updateDeliveryStatusAction(
  _prevState: DeliveryActionResult,
  formData: FormData,
): Promise<DeliveryActionResult> {
  try {
    await assertSameOrigin();

    const user = await requireRole("DELIVERY", "ADMIN");
    const orderId = readField(formData, "orderId");
    const status = readField(formData, "status");
    const notes = readField(formData, "notes", 500);

    if (!orderId || !status) {
      return actionError("Select a valid delivery status.");
    }

    const target = status as DeliveryStatus;
    if (!Object.values(DeliveryStatus).includes(target)) {
      return actionError("Select a valid delivery status.");
    }

    const delivery = await prisma.delivery.findUnique({
      where: { orderId },
      select: {
        id: true,
        status: true,
        personnel: { select: { userId: true } },
        order: {
          select: {
            id: true,
            reference: true,
            customerId: true,
            status: true,
          },
        },
      },
    });

    if (!delivery) return actionError("Delivery not found.");
    if (
      user.role === "DELIVERY" &&
      delivery.personnel?.userId !== user.id
    ) {
      return actionError("You are not assigned to this delivery.");
    }

    if (
      !canAdvanceDelivery(
        {
          deliveryStatus: delivery.status,
          orderStatus: delivery.order.status,
        },
        target,
      )
    ) {
      return actionError("That delivery status change is not allowed.");
    }

    const nextOrderStatus = targetOrderStatus(target);
    const now = new Date();
    const data = await prisma.$transaction(async (tx) => {
      const changed = await tx.delivery.updateMany({
        where: { id: delivery.id, status: delivery.status },
        data: {
          status: target,
          ...(notes ? { notes } : {}),
          ...(target === DeliveryStatus.DELIVERED ? { deliveredAt: now } : {}),
        },
      });
      if (changed.count !== 1) return null;

      let orderStatus = delivery.order.status;
      if (nextOrderStatus && nextOrderStatus !== orderStatus) {
        const orderUpdated = await tx.order.updateMany({
          where: { id: delivery.order.id, status: orderStatus },
          data: { status: nextOrderStatus },
        });
        if (orderUpdated.count !== 1) {
          throw new Error("DELIVERY_ORDER_STATE_CONFLICT");
        }
        orderStatus = nextOrderStatus;
      }

      await notifyUser(
        delivery.order.customerId,
        target === DeliveryStatus.DELIVERED ? "ORDER_COMPLETION" : "DELIVERY_PROGRESS",
        target === DeliveryStatus.DELIVERED ? "Order delivered" : "Delivery progress",
        target === DeliveryStatus.DELIVERED
          ? `Order ${delivery.order.reference} has been delivered.`
          : `Order ${delivery.order.reference} is now: ${target}.`,
        {
          orderReference: delivery.order.reference,
          deliveryStatus: target,
          orderStatus,
        },
        tx,
      );

      return {
        orderId: delivery.order.id,
        deliveryStatus: target,
        orderStatus,
      };
    });

    if (!data) return actionError("The delivery changed while updating. Please retry.");
    return actionSuccess<DeliveryData>(data);
  } catch (error) {
    return failureResult(error);
  }
}

export async function updateCourierLocationAction(
  _prevState: CourierLocationResult,
  formData: FormData,
): Promise<CourierLocationResult> {
  try {
    await assertSameOrigin();

    const user = await requireRole("DELIVERY");
    const orderIdField = formData.get("orderId");
    const parsed = courierLocationSchema.safeParse({
      latitude: formData.get("latitude"),
      longitude: formData.get("longitude"),
      ...(typeof orderIdField === "string" && orderIdField.trim() !== ""
        ? { orderId: orderIdField.trim() }
        : {}),
    });

    if (!parsed.success) {
      return actionError("Enter valid coordinates before sharing your location.", fieldErrorsFrom(parsed.error));
    }

    const personnel = await prisma.deliveryPersonnel.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!personnel) {
      return actionError("No courier profile is linked to your account.");
    }

    if (parsed.data.orderId) {
      const assignment = await prisma.delivery.findFirst({
        where: { orderId: parsed.data.orderId, personnelId: personnel.id },
        select: { id: true },
      });
      if (!assignment) {
        return actionError("You are not assigned to this delivery.");
      }
    }

    const locationUpdatedAt = new Date();
    await prisma.deliveryPersonnel.update({
      where: { id: personnel.id },
      data: {
        currentLatitude: new Prisma.Decimal(parsed.data.latitude.toFixed(7)),
        currentLongitude: new Prisma.Decimal(parsed.data.longitude.toFixed(7)),
        locationUpdatedAt,
      },
    });

    const deliveries = await prisma.delivery.findMany({
      where: { personnelId: personnel.id },
      select: { orderId: true, order: { select: { reference: true } } },
    });

    revalidatePath("/delivery");
    revalidatePath("/customer/orders");
    for (const delivery of deliveries) {
      revalidatePath(`/delivery/${delivery.orderId}`);
      revalidatePath(`/customer/orders/${delivery.order.reference}`);
    }

    return actionSuccess<CourierLocationData>({
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      locationUpdatedAt: locationUpdatedAt.toISOString(),
    });
  } catch (error) {
    return failureResult<CourierLocationData>(error);
  }
}
