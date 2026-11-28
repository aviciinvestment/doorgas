"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/vendors", label: "Vendors", exact: false },
  { href: "/admin/kyc", label: "KYC review", exact: false },
  { href: "/admin/orders", label: "Orders", exact: false },
  { href: "/admin/complaints", label: "Complaints", exact: false },
  { href: "/admin/delivery-personnel", label: "Delivery personnel", exact: false },
  { href: "/admin/settings", label: "Site settings", exact: false },
  { href: "/admin/audit", label: "Audit log", exact: false },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin sections"
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0"
    >
      {links.map(({ href, label, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={[
              "rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors dg-focus-ring",
              active
                ? "bg-brand-800 text-white shadow-sm"
                : "text-ink-600 hover:bg-brand-50 hover:text-brand-800",
            ].join(" ")}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export default AdminNav;
