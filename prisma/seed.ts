import { KycStatus, Prisma, PrismaClient, Role, VendorStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Seed credentials (development only; no real secrets):
// admin@doorgas.local / AdminPass123!
// vendor1@doorgas.local / VendorPass123!
// vendor2@doorgas.local / VendorPass123!
// vendor3@doorgas.local / VendorPass123!
// customer@doorgas.local / CustomerPass123!
// delivery@doorgas.local / DeliveryPass123!

async function upsertUser(params: {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role: Role;
}) {
  const passwordHash = await bcrypt.hash(params.password, 10);
  const emailVerifiedAt = new Date();
  return prisma.user.upsert({
    where: { email: params.email },
    update: {
      name: params.name,
      phone: params.phone,
      role: params.role,
      passwordHash,
      emailVerifiedAt,
    },
    create: {
      email: params.email,
      name: params.name,
      phone: params.phone,
      role: params.role,
      passwordHash,
      emailVerifiedAt,
    },
  });
}

async function seed() {
  const admin = await upsertUser({
    email: process.env.ADMIN_EMAIL ?? "admin@doorgas.local",
    password: "AdminPass123!",
    name: "DoorGas Admin",
    phone: "08000000001",
    role: Role.ADMIN,
  });

  const customer = await upsertUser({
    email: "customer@doorgas.local",
    password: "CustomerPass123!",
    name: "Test Customer",
    phone: "08000000002",
    role: Role.CUSTOMER,
  });

  await prisma.customerProfile.upsert({
    where: { userId: customer.id },
    update: {},
    create: { userId: customer.id },
  });

  const vendors = [
    {
      email: "vendor1@doorgas.local",
      name: "Chukwu Gas",
      businessName: "Chukwu Gas Supply",
      location: "Onitsha Main Market, Anambra",
      latitude: 6.14,
      longitude: 6.82,
      pricePerKg: "1450.00",
      phone: "08000000003",
      frontageImageUrl: "/vendor-frontage.svg",
      openingHours: "Mon-Sat, 8:00am-6:00pm",
      serviceAreas: "Onitsha Main Market, Ogbaru, Idemili",


    },
    {
      email: "vendor2@doorgas.local",
      name: "Nkem Energy",
      businessName: "Nkem Energy Hub",
      location: "Awka Road, Onitsha, Anambra",
      latitude: 6.16,
      longitude: 6.8,
      pricePerKg: "1500.00",
      phone: "08000000004",
      frontageImageUrl: "/vendor-frontage.svg",
      openingHours: "Mon-Sat, 9:00am-5:00pm",
      serviceAreas: "Awka Road, GRA, Nkpor",


    },
    {
      email: "vendor3@doorgas.local",
      name: "Ugo Gas",
      businessName: "Ugo Gas & Logistics",
      location: "Fegge, Onitsha, Anambra",
      latitude: 6.13,
      longitude: 6.81,
      pricePerKg: "1480.00",
      phone: "08000000005",
      frontageImageUrl: "/vendor-frontage.svg",
      openingHours: "Daily, 7:00am-7:00pm",
      serviceAreas: "Fegge, Ochanja, Inland Town",


    },
  ] as const;

  for (const v of vendors) {
    const user = await upsertUser({
      email: v.email,
      password: "VendorPass123!",
      name: v.name,
      phone: v.phone,
      role: Role.VENDOR,
    });

    const vendorProfile = await prisma.vendorProfile.upsert({
      where: { userId: user.id },
      update: {
        status: VendorStatus.APPROVED,
        active: true,
        businessName: v.businessName,
        description: `${v.businessName} verified DoorGas vendor.`,
        frontageImageUrl: v.frontageImageUrl,
        phone: v.phone,
        openingHours: v.openingHours,
        serviceAreas: v.serviceAreas,
        pricePerKg: new Prisma.Decimal(v.pricePerKg),
        location: v.location,

      },
      create: {
        userId: user.id,
        status: VendorStatus.APPROVED,
        active: true,
        businessName: v.businessName,
        description: `${v.businessName} verified DoorGas vendor.`,
        frontageImageUrl: v.frontageImageUrl,
        phone: v.phone,
        openingHours: v.openingHours,
        serviceAreas: v.serviceAreas,
        pricePerKg: new Prisma.Decimal(v.pricePerKg),
        location: v.location,

      },
    });

    const existingPrice = await prisma.vendorPrice.findFirst({
      where: { vendorId: vendorProfile.id, pricePerKg: new Prisma.Decimal(v.pricePerKg) },
    });
    if (!existingPrice) {
      await prisma.vendorPrice.create({
        data: {
          vendorId: vendorProfile.id,
          pricePerKg: new Prisma.Decimal(v.pricePerKg),
        },
      });
    }

    const existingLocation = await prisma.vendorLocation.findFirst({
      where: { vendorId: vendorProfile.id, address: v.location },
      select: { id: true },
    });
    if (existingLocation) {
      await prisma.vendorLocation.update({
        where: { id: existingLocation.id },
        data: {
          latitude: new Prisma.Decimal(v.latitude),
          longitude: new Prisma.Decimal(v.longitude),
          isPrimary: true,
        },
      });
    } else {
      await prisma.vendorLocation.create({
        data: {
          vendorId: vendorProfile.id,
          address: v.location,
          city: "Onitsha",
          state: "Anambra",
          country: "Nigeria",
          latitude: new Prisma.Decimal(v.latitude),
          longitude: new Prisma.Decimal(v.longitude),
          isPrimary: true,
        },
      });
    }


    const existingVerification = await prisma.vendorVerification.findFirst({
      where: { vendorId: vendorProfile.id, status: VendorStatus.APPROVED },
    });
    if (!existingVerification) {
      await prisma.vendorVerification.create({
        data: {
          vendorId: vendorProfile.id,
          status: VendorStatus.APPROVED,
          notes: "Seeded as approved vendor.",
          reviewedBy: admin.id,
          reviewedAt: new Date(),
        },
      });
    }

    const existingVendorKyc = await prisma.vendorKycSubmission.findFirst({
      where: { vendorId: vendorProfile.id, status: KycStatus.APPROVED },
      select: { id: true },
    });
    if (!existingVendorKyc) {
      await prisma.vendorKycSubmission.create({
        data: {
          vendorId: vendorProfile.id,
          businessName: v.businessName,
          businessType: "Retail gas supply",
          bvn: "00000000000",
          cacDocumentUrl: `/seed/kyc/${v.email}-cac.pdf`,
          landCertificateUrl: `/seed/kyc/${v.email}-land.pdf`,
          locationDescription: v.location,
          details: "Seeded KYC record for demo account.",
          status: KycStatus.APPROVED,
          notes: "Seeded as approved KYC.",
          reviewedBy: admin.id,
          reviewedAt: new Date(),
        },
      });
    }
  }

  const delivery = await upsertUser({
    email: "delivery@doorgas.local",
    password: "DeliveryPass123!",
    name: "Test Delivery",
    phone: "08000000006",
    role: Role.DELIVERY,
  });

  const courierLocationUpdatedAt = new Date();

  const personnel = await prisma.deliveryPersonnel.upsert({
    where: { userId: delivery.id },
    update: {
      active: true,
      vehicleType: "Bike",
      plateNumber: "AN-DOOR-001",
      currentLatitude: new Prisma.Decimal(6.15),
      currentLongitude: new Prisma.Decimal(6.82),
      locationUpdatedAt: courierLocationUpdatedAt,
    },
    create: {
      userId: delivery.id,
      active: true,
      vehicleType: "Bike",
      plateNumber: "AN-DOOR-001",
      currentLatitude: new Prisma.Decimal(6.15),
      currentLongitude: new Prisma.Decimal(6.82),
      locationUpdatedAt: courierLocationUpdatedAt,
    },
  });

  const existingCourierKyc = await prisma.courierKycSubmission.findFirst({
    where: { personnelId: personnel.id, status: KycStatus.APPROVED },
    select: { id: true },
  });
  if (!existingCourierKyc) {
    await prisma.courierKycSubmission.create({
      data: {
        personnelId: personnel.id,
        bvn: "00000000000",
        idDocumentUrl: "/seed/kyc/delivery-id.pdf",
        proofOfAddressUrl: "/seed/kyc/delivery-address.pdf",
        vehicleRegistrationUrl: "/seed/kyc/delivery-vehicle.pdf",
        locationDescription: "Onitsha, Anambra, Nigeria",
        status: KycStatus.APPROVED,
        notes: "Seeded as approved KYC.",
        reviewedBy: admin.id,
        reviewedAt: new Date(),
      },
    });
  }
}

seed()
  .then(async () => {
    await prisma.$disconnect();
    console.log("Seed completed");
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
