import Link from "next/link";

import { BrandLogo } from "@/components/brand/BrandLogo";
import type { CurrentUser } from "@/lib/auth";
import { createAccountHref, dashboardHref, findGasHref } from "@/lib/navigation";
import type { SiteSettings } from "@/lib/site-settings";
import { defaultSiteSettings } from "@/lib/site-settings";

const exploreLinks = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#vendors", label: "Find vendors" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#contact", label: "Contact" },
];

function accountLinksFor(user: CurrentUser | null) {
  if (user) {
    return [
      { href: dashboardHref(user.role), label: "Dashboard" },
      { href: findGasHref(user), label: user.role === "CUSTOMER" ? "Find gas" : "Workspace" },
      { href: "/", label: "Home" },
    ];
  }
  return [
    { href: "/login", label: "Log in" },
    { href: createAccountHref(null), label: "Create customer account" },
    { href: "/register/vendor", label: "Register as a vendor" },
  ];
}

export function SiteFooter({ user, settings }: { user: CurrentUser | null; settings?: SiteSettings }) {
  const s = settings ?? defaultSiteSettings;
  const accountLinks = accountLinksFor(user);
  return (
    <footer className="border-t border-brand-900/60 bg-brand-950 text-white">
      <div className="dg-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:py-16">
        <div className="sm:col-span-2 lg:col-span-2">
          <div className="flex items-center">
            <BrandLogo inverse />
          </div>
          <p className="mt-5 max-w-md text-sm leading-7 text-brand-100/80">
            {s.footerTagline}
          </p>
          <div className="mt-6 space-y-2 text-sm text-brand-100/80">
            <p>
              <span className="font-semibold text-white">Email:</span>{" "}
              <a
                href={`mailto:${s.supportEmail}`}
                className="rounded-sm underline decoration-brand-400/60 underline-offset-4 hover:text-white dg-focus-ring"
              >
                {s.supportEmail}
              </a>
            </p>
            {s.supportPhone ? <p><span className="font-semibold text-white">Phone:</span> {s.supportPhone}</p> : null}
            <p>
              <span className="font-semibold text-white">Based in:</span>{" "}
              {s.supportLocation}
            </p>
            <p>
              <span className="font-semibold text-white">Support hours:</span>{" "}
              {s.supportHours}
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-accent-300">
            Explore
          </h2>
          <ul className="mt-5 space-y-3 text-sm text-brand-100/80">
            {exploreLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-sm hover:text-white dg-focus-ring"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-accent-300">
            Get started
          </h2>
          <ul className="mt-5 space-y-3 text-sm text-brand-100/80">
            {accountLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-sm hover:text-white dg-focus-ring"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="dg-container flex flex-col gap-2 py-6 text-xs text-brand-100/60 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} DoorGas. All rights reserved.</p>
          <p>{s.footerNote}</p>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
