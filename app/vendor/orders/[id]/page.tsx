import Link from "next/link";
import { notFound } from "next/navigation";
import { requireVendorUser } from "@/app/vendor/_lib";
import LiveDeliveryMap from "@/components/maps/LiveDeliveryMap";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";
import { formatNaira } from "@/lib/money";

export default async function VendorOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireVendorUser();
  const { id } = await params;
  const order = await prisma.order.findFirst({
    where: { id, vendorId: user.id },
    select: {
      id: true, reference: true, status: true, total: true, deliveryAddress: true, deliveryInstructions: true,
      customer: { select: { name: true, email: true, phone: true } },
      payment: { select: { status: true } },
      delivery: { select: { status: true, personnel: { select: { currentLatitude: true, currentLongitude: true, locationUpdatedAt: true, user: { select: { name: true } } } } } },
      vendor: { select: { vendorProfile: { select: { businessName: true, locations: { orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }], take: 1, select: { latitude: true, longitude: true, address: true } } } } } },
    },
  });
  if (!order) notFound();
  const vendorName = order.vendor.vendorProfile?.businessName ?? "Vendor";
  const vLoc = order.vendor.vendorProfile?.locations[0];
  const vLat = vLoc?.latitude ? Number(vLoc.latitude) : null;
  const vLng = vLoc?.longitude ? Number(vLoc.longitude) : null;
  const c = order.delivery?.personnel;
  const cLat = c?.currentLatitude ? Number(c.currentLatitude) : null;
  const cLng = c?.currentLongitude ? Number(c.currentLongitude) : null;
  return (
    <div className="space-y-6">
      <Link href="/vendor/orders" className="text-sm font-semibold text-brand-700 dg-focus-ring">← Back to orders</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Order</p>
          <h1 className="mt-1 font-mono text-2xl font-bold text-ink-950">{order.reference}</h1>
          <p className="mt-1 text-sm text-ink-600">{order.customer.name ?? order.customer.email}{order.customer.phone ? ` • ${order.customer.phone}` : ""}</p>
        </div>
        <div className="flex gap-2"><StatusBadge status={order.status} />{order.payment ? <Badge tone="brand">Payment {order.payment.status}</Badge> : null}</div>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card title="Delivery details">
          <dl className="space-y-3 text-sm">
            <div><dt className="font-semibold text-ink-800">Delivery address</dt><dd className="mt-1 text-ink-600">{order.deliveryAddress}</dd></div>
            <div><dt className="font-semibold text-ink-800">Instructions</dt><dd className="mt-1 text-ink-600">{order.deliveryInstructions || "None"}</dd></div>
            <div><dt className="font-semibold text-ink-800">Total</dt><dd className="mt-1 font-semibold text-ink-900">{formatNaira(order.total)}</dd></div>
            <div><dt className="font-semibold text-ink-800">Delivery status</dt><dd className="mt-1"><StatusBadge status={order.delivery?.status ?? "UNASSIGNED"} /></dd></div>
            <div><dt className="font-semibold text-ink-800">Courier</dt><dd className="mt-1 text-ink-600">{c?.user.name ?? "Not assigned"}{c?.locationUpdatedAt ? ` • updated ${new Date(c.locationUpdatedAt).toLocaleString("en-NG")}` : ""}</dd></div>
          </dl>
        </Card>
        <Card title="Live delivery map" description="Track courier location. Updates when courier turns on live map sharing.">
          {vLat != null && vLng != null ? (
            <LiveDeliveryMap reference={order.reference} initialVendor={{ latitude: vLat, longitude: vLng, name: vendorName, address: vLoc?.address ?? null }} initialCourier={cLat != null && cLng != null ? { latitude: cLat, longitude: cLng, name: c?.user.name ?? "Courier", locationUpdatedAt: c?.locationUpdatedAt?.toISOString() ?? null } : null} />
          ) : <p className="text-sm text-ink-600">Set your primary business location to enable map tracking.</p>}
        </Card>
      </div>
    </div>
  );
}