"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertSameOrigin, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { actionError, actionSuccess, type ActionResult } from "@/lib/http";

const schema = z.object({ priceId: z.string().cuid(), active: z.enum(["true","false"]) });

export async function toggleVendorPriceAction(formData: FormData): Promise<ActionResult> {
  try {
    await assertSameOrigin();
    const user = await requireRole("VENDOR", "ADMIN");
    const parsed = schema.safeParse({ priceId: formData.get("priceId"), active: formData.get("active") });
    if (!parsed.success) return actionError("Invalid request.");
    const price = await prisma.vendorPrice.findUnique({ where: { id: parsed.data.priceId }, select: { id: true, vendorId: true, vendor: { select: { userId: true } } } });
    if (!price) return actionError("Price not found.");
    if (user.role === "VENDOR" && price.vendor.userId !== user.id) return actionError("Not authorized.");
    await prisma.vendorPrice.update({ where: { id: price.id }, data: { active: parsed.data.active === "true" } });
    revalidatePath("/vendor/prices");
    revalidatePath("/admin/vendors");
    revalidatePath("/");
    return { ...actionSuccess(), message: parsed.data.active === "true" ? "Product shown." : "Product hidden from customers." };
  } catch (e) {
    console.error("toggleVendorPriceAction", e);
    return actionError("Unable to update product visibility.");
  }
}
