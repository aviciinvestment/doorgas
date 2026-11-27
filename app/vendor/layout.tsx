import type { ReactNode } from "react";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";
import { VendorNav } from "@/components/vendor/VendorNav";
import { VendorProfileNotice } from "@/components/vendor/VendorProfileNotice";
import { requireVendorUser } from "@/app/vendor/_lib";

export const dynamic = "force-dynamic";

export default async function VendorLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await requireVendorUser();

  return (
    <div className="min-h-screen bg-surface-base">
      <header className="border-b border-surface-border bg-surface-raised">
        <div className="dg-container flex flex-wrap items-center justify-between gap-4 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
              Vendor workspace
            </p>
            <p className="mt-1 text-sm text-ink-500">{user.email}</p>
          </div>
          <form action={logout}>
            <Button type="submit" variant="secondary" size="sm">
              Log out
            </Button>
          </form>
        </div>
        <VendorNav />
      </header>

      <div className="dg-container space-y-8 py-8 sm:py-10">
        {!user.vendorProfileId ? <VendorProfileNotice /> : null}
        {children}
      </div>
    </div>
  );
}
