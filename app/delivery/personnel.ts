import { prisma } from "@/lib/db";

export type AssignablePersonnel = {
  id: string;
  name: string;
  phone: string | null;
};

function toAssignable(
  records: Array<{
    id: string;
    user: { name: string | null; phone: string | null };
  }>,
): AssignablePersonnel[] {
  return records.map((record) => ({
    id: record.id,
    name: record.user.name ?? "Unnamed personnel",
    phone: record.user.phone,
  }));
}

export async function getAllActivePersonnel(): Promise<AssignablePersonnel[]> {
  const records = await prisma.deliveryPersonnel.findMany({
    where: { active: true },
    select: { id: true, user: { select: { name: true, phone: true } } },
    orderBy: { createdAt: "asc" },
  });
  return toAssignable(records);
}

export async function getActivePersonnelForVendor(
  vendorUserId: string,
): Promise<AssignablePersonnel[]> {
  const records = await prisma.deliveryPersonnel.findMany({
    where: { active: true },
    select: { id: true, user: { select: { name: true, phone: true } } },
    orderBy: { createdAt: "asc" },
  });

  const eligible: typeof records = [];
  for (const record of records) {
    const assignments = await prisma.delivery.findMany({
      where: { personnelId: record.id },
      select: { order: { select: { vendorId: true } } },
    });
    if (assignments.some((assignment) => assignment.order.vendorId !== vendorUserId)) {
      continue;
    }
    eligible.push(record);
  }

  return toAssignable(eligible);
}
