"use server";

import { revalidatePath } from "next/cache";
import { assertSameOrigin, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { actionError, actionSuccess, type ActionResult } from "@/lib/http";

function str(formData: FormData, key: string, max = 500): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function updateSiteSettingsAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    await assertSameOrigin();
    await requireRole("ADMIN");
    const data = {
      supportEmail: str(formData, "supportEmail", 200) || "hello@doorgas.ng",
      supportPhone: str(formData, "supportPhone", 60),
      supportLocation: str(formData, "supportLocation", 200),
      supportHours: str(formData, "supportHours", 200),
      footerTagline: str(formData, "footerTagline", 500),
      footerNote: str(formData, "footerNote", 200),
      dispatchEmail: str(formData, "dispatchEmail", 200),
      heroTitle: str(formData, "heroTitle", 200),
      heroSubtitle: str(formData, "heroSubtitle", 500),
      announcementBar: str(formData, "announcementBar", 300),
    };
    await (prisma as any).siteSetting.upsert({
      where: { id: "default" },
      create: { id: "default", ...data },
      update: data,
    });
    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");
    return { ...actionSuccess(), message: "Site settings saved." };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "UNAUTHORIZED" || msg === "FORBIDDEN") return actionError("Not authorized.");
    console.error("updateSiteSettingsAction failed", e);
    return actionError("Could not save settings. Ensure the database migration has been applied.");
  }
}
