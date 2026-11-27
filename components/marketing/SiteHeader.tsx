import Link from "next/link";

import { Button } from "@/components/ui/Button";

const discoveryLinks = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#vendors", label: "Vendors" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#contact", label: "Contact" },
];

function LogoMark() {
  return (
    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-800 shadow-soft">
      <svg
        aria-hidden="true"
        viewBox="0 0 32 32"
        className="h-6 w-6"
        fill="none"
      >
        <path
          d="M16 2.5C13.1 6.6 7 13.7 7 19a9 9 0 0 0 18 0c0-5.3-6.1-12.4-9-16.5Z"
          fill="rgb(var(--accent-400))"
        />
        <path
          d="M16 11.5c2.7 3 4.4 5.1 4.4 7.3a4.4 4.4 0 0 1-8.8 0c0-2.2 1.7-4.3 4.4-7.3Z"
          fill="white"
        />
      </svg>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-surface-border/80 bg-surface-raised/90 backdrop-blur-md">
      <div className="dg-container flex h-16 items-center justify-between gap-4 lg:h-20">
        <Link
          href="/#top"
          aria-label="DoorGas home"
          className="flex shrink-0 items-center gap-2.5 rounded-lg dg-focus-ring"
        >
          <LogoMark />
          <span className="font-display text-xl font-bold tracking-tight text-ink-950">
            Door<span className="text-accent-700">Gas</span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 lg:flex"
        >
          {discoveryLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md text-sm font-medium text-ink-600 transition-colors hover:text-brand-700 dg-focus-ring"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/register/vendor"
            className="rounded-md text-sm font-medium text-ink-600 transition-colors hover:text-brand-700 dg-focus-ring"
          >
            For vendors
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden rounded-md px-2 py-1 text-sm font-semibold text-ink-800 transition-colors hover:text-brand-700 dg-focus-ring lg:inline-flex"
          >
            Login
          </Link>
          <span className="hidden sm:block">
            <Button href="/register/customer" size="sm">
              Get started
            </Button>
          </span>

          <details className="relative lg:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-xl border border-surface-border bg-white text-ink-700 dg-focus-ring [&::-webkit-details-marker]:hidden">
              <span className="sr-only">Open navigation menu</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="h-5 w-5"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <div className="absolute right-0 top-12 w-72 rounded-panel border border-surface-border bg-white p-3 shadow-float">
              <nav aria-label="Mobile" className="flex flex-col">
                {discoveryLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 dg-focus-ring"
                  >
                    {link.label}
                  </Link>
                ))}
                <div className="my-2 h-px bg-surface-border" />
                <Link
                  href="/register/vendor"
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 dg-focus-ring"
                >
                  List your business
                </Link>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 dg-focus-ring"
                >
                  Login
                </Link>
                <Button href="/register/customer" size="sm" fullWidth className="mt-2">
                  Get started
                </Button>
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export default SiteHeader;
