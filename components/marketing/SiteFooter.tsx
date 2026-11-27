import Link from "next/link";

const exploreLinks = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#vendors", label: "Find vendors" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#contact", label: "Contact" },
];

const accountLinks = [
  { href: "/login", label: "Log in" },
  { href: "/register/customer", label: "Create customer account" },
  { href: "/register/vendor", label: "Register as a vendor" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-brand-900/60 bg-brand-950 text-white">
      <div className="dg-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:py-16">
        <div className="sm:col-span-2 lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10">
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
            <span className="font-display text-xl font-bold tracking-tight">
              Door<span className="text-accent-300">Gas</span>
            </span>
          </div>
          <p className="mt-5 max-w-md text-sm leading-7 text-brand-100/80">
            A trusted marketplace for cooking gas. Discover verified businesses,
            compare prices, follow the ones you trust and order for delivery.
          </p>
          <div className="mt-6 space-y-2 text-sm text-brand-100/80">
            <p>
              <span className="font-semibold text-white">Email:</span>{" "}
              <a
                href="mailto:hello@doorgas.ng"
                className="rounded-sm underline decoration-brand-400/60 underline-offset-4 hover:text-white dg-focus-ring"
              >
                hello@doorgas.ng
              </a>
            </p>
            <p>
              <span className="font-semibold text-white">Based in:</span>{" "}
              Onitsha, Anambra State, Nigeria
            </p>
            <p>
              <span className="font-semibold text-white">Support hours:</span>{" "}
              Monday to Saturday, 8:00am to 6:00pm WAT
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
          <p>Built for Onitsha, designed to grow across Nigeria.</p>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
