import { notFound } from "next/navigation";

import { VendorEditForm } from "@/components/admin/VendorEditForm";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { prisma } from "@/lib/db";

export default async function AdminVendorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vendor = await prisma.vendorProfile.findUnique({
    where: { id },
    select: {
      id: true,
      businessName: true,
      description: true,
      frontageImageUrl: true,
      phone: true,
      openingHours: true,
      serviceAreas: true,
      location: true,
      pricePerKg: true,
      status: true,
      active: true,
      user: { select: { email: true } },
    },
  });

  if (!vendor) notFound();

  return (
    <div className="space-y-6">
      <Button href="/admin/vendors" variant="ghost" size="sm">
        ← Back to vendors
      </Button>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Vendor record
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">
          {vendor.businessName}
        </h1>
        <p className="mt-2 text-sm text-ink-500">{vendor.user.email}</p>
      </div>
      <Card
        title="Public showcase and business details"
        description="Changes are audit logged and the vendor is notified."
      >
        <VendorEditForm
          vendorId={vendor.id}
          businessName={vendor.businessName}
          description={vendor.description ?? ""}
          frontageImageUrl={vendor.frontageImageUrl ?? ""}
          phone={vendor.phone ?? ""}
          openingHours={vendor.openingHours ?? ""}
          serviceAreas={vendor.serviceAreas ?? ""}
          location={vendor.location}
          pricePerKg={vendor.pricePerKg?.toString() ?? ""}
          status={vendor.status}
          active={vendor.active}
        />
      </Card>
    </div>
  );
}
