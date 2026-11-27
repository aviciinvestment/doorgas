import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { logout } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { Button } from "@/components/ui/Button";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function getAdmin() {
  try {
    return await requireRole("ADMIN");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED" || message === "FORBIDDEN") {
      redirect("/login?error=unauthorized");
    }
    throw error;
  }
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await getAdmin();

  return (
    <div className="min-h-screen bg-surface-base">
      <header className="border-b border-surface-border bg-surface-raised">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/admin"
              className="text-lg font-bold tracking-tight text-ink-950 dg-focus-ring"
            >
              DoorGas <span className="text-brand-700">Admin</span>
            </Link>
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-ink-500 sm:inline">{admin.email}</span>
              <form action={logout}>
                <Button type="submit" size="sm" variant="ghost">
                  Log out
                </Button>
              </form>
            </div>
          </div>
          <AdminNav />
        </div>
      </header>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}
