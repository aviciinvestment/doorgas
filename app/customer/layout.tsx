import type { ReactNode } from "react";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { requireCustomer } from "@/components/customer/guard";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

const customerLinks = [
  { href: "/customer", label: "Overview" },
  { href: "/customer/vendors", label: "Vendors" },
  { href: "/customer/following", label: "Following" },
  { href: "/customer/orders", label: "Orders" },
  { href: "/customer/addresses", label: "Addresses" },
  { href: "/customer/reviews", label: "Reviews" },
  { href: "/customer/complaints", label: "Complaints" },
];

export default async function CustomerLayout({ children }: { children: ReactNode }) {
  const user = await requireCustomer();
  const displayName = user.name?.trim() || user.email;

  return (
    <div className="min-h-screen bg-surface-base">
      <header className="border-b border-surface-border bg-surface-raised">
        <div className="dg-container flex flex-col gap-5 py-5 sm:py-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/customer"
              className="grid h-10 w-10 place-items-center rounded-xl bg-brand-800 text-sm font-bold text-white dg-focus-ring"
              aria-label="DoorGas customer overview"
            >
              DG
            </Link>
            <div>
              <p className="text-sm font-bold tracking-tight text-ink-950">DoorGas</p>
              <p className="text-xs text-ink-500">Customer dashboard</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
            <div className="min-w-0 text-left lg:text-right">
              <p className="truncate text-sm font-semibold text-ink-900">{displayName}</p>
              <p className="truncate text-xs text-ink-500">{user.email}</p>
            </div>
            <form action={logout}>
              <Button type="submit" variant="secondary" size="sm">
                Log out
              </Button>
            </form>
          </div>
        </div>

        <nav aria-label="Customer dashboard">
          <div className="dg-container overflow-x-auto">
            <ul className="flex min-w-max gap-1 py-2 text-sm font-semibold">
              {customerLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="block rounded-lg px-3 py-2 text-brand-800 transition-colors hover:bg-brand-50 hover:text-brand-900 dg-focus-ring"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </header>

      <div className="dg-container py-8 sm:py-10">{children}</div>
    </div>
  );
}
