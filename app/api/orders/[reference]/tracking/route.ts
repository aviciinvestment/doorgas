import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";

function toNumber(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "object" && value !== null && "toNumber" in value) {
    const n = (value as { toNumber: () => number }).toNumber();
    return Number.isFinite(n) ? n : null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  try {
    const user = await requireRole("CUSTOMER", "ADMIN", "VENDOR", "DELIVERY");
    const { reference } = await params;
    if (!reference || reference.length > 255) {
      return NextResponse.json({ error: "Invalid reference" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { reference },
      select: {
        id: true,
        reference: true,
        status: true,
        customerId: true,
        vendorId: true,
        vendor: {
          select: {
            vendorProfile: {
              select: {
                businessName: true,
                locations: {
                  orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }],
                  take: 1,
                  select: { latitude: true, longitude: true, address: true },
                },
              },
            },
          },
        },
        delivery: {
          select: {
            status: true,
            personnel: {
              select: {
                currentLatitude: true,
                currentLongitude: true,
                locationUpdatedAt: true,
                user: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const isOwner =
      user.role === "ADMIN" ||
      order.customerId === user.id ||
      order.vendorId === user.id ||
      (user.role === "DELIVERY" &&
        !!(await prisma.delivery.findFirst({
          where: { orderId: order.id, personnel: { userId: user.id } },
          select: { id: true },
        })));
    if (!isOwner) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const vendorLocation = order.vendor.vendorProfile?.locations[0];
    const courier = order.delivery?.personnel;
    return NextResponse.json({
      reference: order.reference,
      orderStatus: order.status,
      deliveryStatus: order.delivery?.status ?? null,
      vendor: {
        name: order.vendor.vendorProfile?.businessName ?? "Vendor",
        latitude: toNumber(vendorLocation?.latitude),
        longitude: toNumber(vendorLocation?.longitude),
        address: vendorLocation?.address ?? null,
      },
      courier: courier
        ? {
            name: courier.user.name ?? "Courier",
            latitude: toNumber(courier.currentLatitude),
            longitude: toNumber(courier.currentLongitude),
            locationUpdatedAt: courier.locationUpdatedAt?.toISOString() ?? null,
          }
        : null,
    });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Unable to load tracking" }, { status: 500 });
  }
}