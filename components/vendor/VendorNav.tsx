import Link from "next/link";

const links = [
  { href: "/vendor", label: "Overview" },
  { href: "/vendor/orders", label: "Orders" },
  { href: "/vendor/prices", label: "Prices" },
  { href: "/vendor/profile", label: "Profile" },
  { href: "/vendor/verification", label: "Verification" },
  { href: "/delivery/assign", label: "Delivery assignment" },
];

const linkClasses =
  "block rounded-lg px-3 py-2 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 dg-focus-ring";

export function VendorNav() {
  return (
    <>
      <nav
        aria-label="Vendor sections"
        className="hidden border-t border-surface-border/70 py-2 md:block"
      >
        <ul className="dg-container flex flex-wrap gap-1">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={linkClasses}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <details className="border-t border-surface-border/70 md:hidden">
        <summary className="dg-container flex cursor-pointer list-none items-center justify-between py-3 text-sm font-semibold text-ink-800 [&::-webkit-details-marker]:hidden">
          Vendor menu
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4 text-brand-700"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <nav aria-label="Vendor sections (mobile)" className="dg-container pb-4">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={linkClasses}>
              {link.label}
            </Link>
          ))}
        </nav>
      </details>
    </>
  );
}
