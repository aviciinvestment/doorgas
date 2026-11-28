import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DeliveryLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await requireRole("DELIVERY", "ADMIN");

  return (
    <div className="min-h-screen bg-surface-base">
      <header className="border-b border-surface-border bg-surface-raised">
        <div className="dg-container flex flex-wrap items-center justify-between gap-4 py-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
            Delivery workspace
          </p>
          <span className="text-sm text-ink-500">{user.email}</span>
        </div>
      </header>
      <div className="dg-container py-8 sm:py-10">{children}</div>
    </div>
  );
}
