import { prisma } from "@/lib/db";

export type SiteSettings = {
  supportEmail: string;
  supportPhone: string;
  supportLocation: string;
  supportHours: string;
  footerTagline: string;
  footerNote: string;
  dispatchEmail: string;
  heroTitle: string;
  heroSubtitle: string;
  announcementBar: string;
};

export const defaultSiteSettings: SiteSettings = {
  supportEmail: "victorychibuakunna@gmail.com",
  supportPhone: "",
  supportLocation: "Onitsha, Anambra State, Nigeria",
  supportHours: "Monday to Saturday, 8:00am to 6:00pm WAT",
  footerTagline: "A trusted marketplace for cooking gas. Discover verified businesses, compare prices, follow the ones you trust and order for delivery.",
  footerNote: "Built for Onitsha, designed to grow across Nigeria.",
  dispatchEmail: "victorychibuakunna@gmail.com",
  heroTitle: "Cooking gas delivery you can trust",
  heroSubtitle: "Find verified vendors near you, compare prices, and order cooking gas with confidence.",
  announcementBar: "",
};

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const row = await (prisma as any).siteSetting.findUnique({ where: { id: "default" } });
    if (!row) return defaultSiteSettings;
    return { ...defaultSiteSettings, ...row };
  } catch {
    return defaultSiteSettings;
  }
}
