"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/Button";
import type { CurrentUser } from "@/lib/auth";
import { createAccountHref, dashboardHref } from "@/lib/navigation";

const discoveryLinks = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#vendors", label: "Vendors" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#contact", label: "Contact" },
];

const dashboards: Record<CurrentUser["role"], { href: string; label: string }> = {
  ADMIN: { href: "/admin", label: "Admin dashboard" },
  CUSTOMER: { href: "/customer", label: "Customer dashboard" },
  DELIVERY: { href: "/delivery", label: "Delivery dashboard" },
  VENDOR: { href: "/vendor", label: "Vendor dashboard" },
};

function LogoutButton({ className = "" }: { className?: string }) {
  return (
    <form action={logout}>
      <Button type="submit" variant="ghost" size="sm" className={className}>
        Log out
      </Button>
    </form>
  );
}

export function SiteHeader({ user }: { user: CurrentUser | null }) {
  const dashboard = user ? dashboards[user.role] : null;
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMobileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-surface-border/80 bg-surface-raised/95 backdrop-blur-md">
      <div className="dg-container flex h-16 items-center justify-between gap-4 lg:h-20">
        <Link
          href="/#top"
          aria-label="DoorGas home"
          className="flex shrink-0 items-center rounded-xl dg-focus-ring"
        >
          <BrandLogo />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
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
            href={user ? dashboardHref(user.role) : "/register/vendor"}
            className="rounded-md text-sm font-medium text-ink-600 transition-colors hover:text-brand-700 dg-focus-ring"
          >
            For vendors
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {user && dashboard ? (
            <>
              <Link
                href={dashboard.href}
                aria-label={dashboard.label}
                className="hidden rounded-md px-2 py-1 text-sm font-semibold text-ink-800 transition-colors hover:text-brand-700 dg-focus-ring lg:inline-flex"
              >
                Dashboard
              </Link>
              <div className="hidden sm:block">
                <LogoutButton />
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-md px-2 py-1 text-sm font-semibold text-ink-800 transition-colors hover:text-brand-700 dg-focus-ring lg:inline-flex"
              >
                Login
              </Link>
              <span className="hidden sm:block">
                <Button href={createAccountHref(user)} size="sm" className="dg-lift">
                  Get started
                </Button>
              </span>
            </>
          )}

          <div
            ref={menuRef}
            className="relative lg:hidden"
            onMouseLeave={() => setMobileOpen(false)}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMobileOpen(false);
            }}
          >
            <button
              type="button"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              onClick={() => setMobileOpen((v) => !v)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-surface-border bg-white text-ink-700 dg-focus-ring"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="h-5 w-5"
              >
                <path d={mobileOpen ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
              </svg>
            </button>
            {mobileOpen ? (
              <div
                id="mobile-nav"
                className="absolute right-0 top-12 z-50 w-72 rounded-panel border border-surface-border bg-surface-raised p-3 shadow-float"
              >
                <nav aria-label="Mobile" className="flex flex-col">
                  {discoveryLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={closeMobile}
                      className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 dg-focus-ring"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <div className="my-2 h-px bg-surface-border" />
                  <Link
                    href={user ? dashboardHref(user.role) : "/register/vendor"}
                    onClick={closeMobile}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 dg-focus-ring"
                  >
                    List your business
                  </Link>
                  {user && dashboard ? (
                    <>
                      <Link
                        href={dashboard.href}
                        aria-label={dashboard.label}
                        onClick={closeMobile}
                        className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 dg-focus-ring"
                      >
                        {dashboard.label}
                      </Link>
                      <div className="mt-1">
                        <LogoutButton className="w-full" />
                      </div>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        onClick={closeMobile}
                        className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800 dg-focus-ring"
                      >
                        Login
                      </Link>
                      <Button href={createAccountHref(user)} size="sm" fullWidth className="mt-2" onClick={closeMobile as any}>
                        Get started
                      </Button>
                    </>
                  )}
                </nav>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

export default SiteHeader;
