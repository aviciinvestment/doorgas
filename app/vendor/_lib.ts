import { redirect } from "next/navigation";
import { OrderStatus } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = [
  OrderStatus.ACCEPTED,
  OrderStatus.PREPARING,
  OrderStatus.READY_FOR_DELIVERY,
  OrderStatus.OUT_FOR_DELIVERY,
];

export const ORDER_FILTERS: readonly { value: "ALL" | OrderStatus; label: string }[] = [
  { value: "ALL", label: "All orders" },
  { value: OrderStatus.PENDING_PAYMENT, label: "Pending payment" },
  { value: OrderStatus.PAYMENT_CONFIRMED, label: "Payment confirmed" },
  { value: OrderStatus.AWAITING_VENDOR_ACCEPTANCE, label: "Awaiting acceptance" },
  { value: OrderStatus.ACCEPTED, label: "Accepted" },
  { value: OrderStatus.PREPARING, label: "Preparing" },
  { value: OrderStatus.READY_FOR_DELIVERY, label: "Ready for delivery" },
  { value: OrderStatus.OUT_FOR_DELIVERY, label: "Out for delivery" },
  { value: OrderStatus.DELIVERED, label: "Delivered" },
  { value: OrderStatus.REJECTED, label: "Rejected" },
  { value: OrderStatus.CANCELLED, label: "Cancelled" },
  { value: OrderStatus.REFUNDED, label: "Refunded" },
];

export function statusLabel(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function parseOrderFilter(value: string | string[] | undefined): "ALL" | OrderStatus {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate) return "ALL";

  return ORDER_FILTERS.some((filter) => filter.value === candidate)
    ? (candidate as "ALL" | OrderStatus)
    : "ALL";
}

export function formatDateTime(value: Date | string): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export async function requireVendorUser() {
  try {
    return await requireRole("VENDOR");
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      redirect("/login");
    }
    redirect("/");
  }
}

export function getVendorProfile(userId: string) {
  return prisma.vendorProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      userId: true,
      status: true,
      active: true,
      businessName: true,
      description: true,
      frontageImageUrl: true,
      phone: true,
      openingHours: true,
      serviceAreas: true,
      location: true,
      pricePerKg: true,
      createdAt: true,
      prices: {
        orderBy: [{ effectiveAt: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        take: 20,
        select: {
          id: true,
          pricePerKg: true,
          active: true,
          effectiveAt: true,
          createdAt: true,
        },
      },
      verifications: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          notes: true,
          reviewedAt: true,
          createdAt: true,
        },
      },
      documents: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          url: true,
          createdAt: true,
        },
      },
    },
  });
}
