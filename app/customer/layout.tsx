import type { ReactNode } from "react";
import Link from "next/link";
import { requireCustomer } from "@/components/customer/guard";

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
        <div className="dg-container flex flex-col gap-2 py-4 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
            Customer workspace
          </p>
          <div className="min-w-0 text-left lg:text-right">
            <p className="truncate text-sm font-semibold text-ink-900">{displayName}</p>
            <p className="truncate text-xs text-ink-500">{user.email}</p>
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
