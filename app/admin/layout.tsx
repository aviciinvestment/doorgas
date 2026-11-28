import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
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
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
              Admin workspace
            </span>
            <span className="hidden text-sm text-ink-500 sm:inline">{admin.email}</span>
          </div>
          <AdminNav />
        </div>
      </header>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}
