import { Prisma, PrismaClient, Role, VendorStatus } from "@prisma/client";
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
  return prisma.user.upsert({
    where: { email: params.email },
    update: {
      name: params.name,
      phone: params.phone,
      role: params.role,
      passwordHash,
    },
    create: {
      email: params.email,
      name: params.name,
      phone: params.phone,
      role: params.role,
      passwordHash,
    },
  });
}

async function seed() {
  const admin = await upsertUser({
    email: "admin@doorgas.local",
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
      pricePerKg: "1450.00",
      phone: "08000000003",
    },
    {
      email: "vendor2@doorgas.local",
      name: "Nkem Energy",
      businessName: "Nkem Energy Hub",
      location: "Awka Road, Onitsha, Anambra",
      pricePerKg: "1500.00",
      phone: "08000000004",
    },
    {
      email: "vendor3@doorgas.local",
      name: "Ugo Gas",
      businessName: "Ugo Gas & Logistics",
      location: "Fegge, Onitsha, Anambra",
      pricePerKg: "1480.00",
      phone: "08000000005",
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
        pricePerKg: new Prisma.Decimal(v.pricePerKg),
        location: v.location,
      },
      create: {
        userId: user.id,
        status: VendorStatus.APPROVED,
        active: true,
        businessName: v.businessName,
        description: `${v.businessName} verified DoorGas vendor.`,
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
    });
    if (!existingLocation) {
      await prisma.vendorLocation.create({
        data: {
          vendorId: vendorProfile.id,
          address: v.location,
          city: "Onitsha",
          state: "Anambra",
          country: "Nigeria",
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
  }

  const delivery = await upsertUser({
    email: "delivery@doorgas.local",
    password: "DeliveryPass123!",
    name: "Test Delivery",
    phone: "08000000006",
    role: Role.DELIVERY,
  });

  await prisma.deliveryPersonnel.upsert({
    where: { userId: delivery.id },
    update: { active: true, vehicleType: "Bike", plateNumber: "AN-DOOR-001" },
    create: {
      userId: delivery.id,
      active: true,
      vehicleType: "Bike",
      plateNumber: "AN-DOOR-001",
    },
  });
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
