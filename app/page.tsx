import Link from "next/link";
import type { ReactNode } from "react";

import { FeaturedVendors, type FeaturedVendor } from "@/components/marketing/FeaturedVendors";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type IconName =
  | "shield"
  | "tag"
  | "lock"
  | "truck"
  | "search"
  | "heart"
  | "bag"
  | "wallet"
  | "pin"
  | "check";

const iconPaths: Record<IconName, ReactNode> = {
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.6 3.1 8.5 7 10 3.9-1.5 7-5.4 7-10V6l-7-3Z" />
      <path d="m9.5 12 1.8 1.8 3.4-3.6" />
    </>
  ),
  tag: (
    <>
      <path d="M20 13 13 20a2 2 0 0 1-2.8 0L4 13.8V4h9.8L20 10.2a2 2 0 0 1 0 2.8Z" />
      <circle cx="8.5" cy="8.5" r="1.2" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  truck: (
    <>
      <path d="M3 7h11v9H3z" />
      <path d="M14 10h4l3 3v3h-7z" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="18" cy="18" r="2" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </>
  ),
  heart: (
    <path d="M20.8 9.2c0 4.5-8.8 10.4-8.8 10.4S3.2 13.7 3.2 9.2a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z" />
  ),
  bag: (
    <>
      <path d="M6 8h12l1 12H5L6 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="7" width="18" height="12" rx="2" />
      <path d="M3 10h18M16 14h2" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  check: <path d="m5 12 4.5 4.5L19 7" />,
};

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {iconPaths[name]}
    </svg>
  );
}

const previewItems = [
  {
    icon: "shield" as const,
    title: "Verified businesses only",
    description: "Approved vendors are clearly marked.",
  },
  {
    icon: "tag" as const,
    title: "Clear price per kilogram",
    description: "Compare before you commit.",
  },
  {
    icon: "lock" as const,
    title: "Secure Paystack checkout",
    description: "Payments verified before fulfilment.",
  },
];

const trustItems = [
  {
    icon: "shield" as const,
    title: "Verified vendors",
    description: "Reviewed before going live.",
  },
  {
    icon: "tag" as const,
    title: "Transparent pricing",
    description: "Per-kilogram rates up front.",
  },
  {
    icon: "wallet" as const,
    title: "Secure payments",
    description: "Checked through Paystack.",
  },
  {
    icon: "truck" as const,
    title: "Delivery tracking",
    description: "Follow your order's progress.",
  },
];

const steps = [
  {
    title: "Discover",
    description:
      "Browse approved gas businesses near you and compare their listed prices per kilogram.",
    icon: "search" as const,
  },
  {
    title: "Follow",
    description:
      "Follow the vendors you trust so their updates and prices are easy to find again.",
    icon: "heart" as const,
  },
  {
    title: "Order",
    description:
      "Choose a vendor, enter your quantity and provide clear delivery details in minutes.",
    icon: "bag" as const,
  },
  {
    title: "Pay & deliver",
    description:
      "Pay securely, receive confirmation and track your gas as it moves to your door.",
    icon: "truck" as const,
  },
];

const faqs = [
  {
    question: "How do I know a vendor is verified?",
    answer:
      "Every business is reviewed by an administrator before it appears in the marketplace. Approved businesses are shown with a verified status, so check that badge before you order.",
  },
  {
    question: "Can I see the price before I place an order?",
    answer:
      "Where a vendor has published a price, you will see the cost per kilogram on the vendor card and again in the order summary. The final total, including delivery, is shown before payment.",
  },
  {
    question: "How does payment work?",
    answer:
      "DoorGas uses Paystack. Order totals are calculated on the server and payment is verified before an order moves to fulfilment. A browser redirect alone never marks an order as paid.",
  },
  {
    question: "Can I follow a vendor I like?",
    answer:
      "Yes. Follow approved vendors from their profiles so you can return to them quickly and see updates when their details change.",
  },
  {
    question: "Is delivery available in my area?",
    answer:
      "DoorGas launches in Onitsha, Anambra State. Availability depends on approved vendors and delivery coverage in your area; more locations will be added as the network grows.",
  },
];

async function getFeaturedVendors(): Promise<FeaturedVendor[]> {
  try {
    const vendors = await prisma.vendorProfile.findMany({
      where: { status: "APPROVED", active: true },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        businessName: true,
        location: true,
        pricePerKg: true,
        prices: {
          orderBy: { effectiveAt: "desc" },
          take: 1,
          select: { pricePerKg: true },
        },
      },
    });

    return vendors.map((vendor) => ({
      id: vendor.id,
      businessName: vendor.businessName,
      location: vendor.location,
      pricePerKg: (vendor.prices[0]?.pricePerKg ?? vendor.pricePerKg)?.toString() ?? null,
      verified: true,
    }));
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const featuredVendors = await getFeaturedVendors();

  return (
    <>
      <section
        id="top"
        className="relative overflow-hidden border-b border-surface-border bg-gradient-to-b from-white via-surface-base to-surface-base"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand-100/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-accent-100/60 blur-3xl"
        />
        <div className="dg-container relative grid gap-12 py-16 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-24">
          <div>
            <Badge tone="brand" dot>
              Now serving Onitsha, Anambra State
            </Badge>
            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink-950 sm:text-5xl lg:text-[3.6rem]">
              Cooking gas,{" "}
              <span className="text-brand-700">delivered with confidence.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-ink-600">
              Discover verified gas businesses nearby, follow the ones you
              trust, order in minutes and pay securely for delivery.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button href="/register/customer" size="lg">
                Find gas near me
              </Button>
              <Button href="/register/vendor" size="lg" variant="secondary">
                I&apos;m a gas vendor
              </Button>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-500">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="shield" className="h-4 w-4 text-brand-600" />
                Verified businesses
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="lock" className="h-4 w-4 text-brand-600" />
                Secure checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="h-4 w-4 text-brand-600" />
                No hidden prices
              </span>
            </p>
          </div>

          <div className="relative">
            <div className="rounded-panel border border-surface-border bg-white p-5 shadow-float sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-ink-500">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full bg-success"
                  />
                  Marketplace preview
                </p>
                <Badge tone="accent">Onitsha</Badge>
              </div>

              <div className="mt-6 rounded-2xl border border-surface-border bg-surface-base p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">
                  Your location
                </p>
                <div className="mt-2 flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm">
                  <Icon name="pin" className="h-5 w-5 shrink-0 text-brand-600" />
                  <span className="text-sm font-medium text-ink-800">
                    Onitsha, Anambra State
                  </span>
                </div>
                <Button href="/register/customer" fullWidth className="mt-3">
                  Check availability
                </Button>
              </div>

              <ul className="mt-6 space-y-4">
                {previewItems.map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon name={item.icon} className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-ink-800">
                        {item.title}
                      </span>
                      <span className="block text-xs leading-5 text-ink-500">
                        {item.description}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-surface-border bg-white px-4 py-3 shadow-soft sm:block">
              <p className="text-xs font-semibold text-ink-800">
                Follow vendors you trust
              </p>
              <p className="mt-1 text-xs text-ink-500">
                One place for updates and reorders.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Why DoorGas" className="border-b border-surface-border bg-white">
        <div className="dg-container grid grid-cols-2 gap-x-6 gap-y-8 py-10 lg:grid-cols-4">
          {trustItems.map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Icon name={item.icon} className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-ink-900">
                  {item.title}
                </span>
                <span className="block text-xs leading-5 text-ink-500">
                  {item.description}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-24 py-20 sm:py-24">
        <div className="dg-container">
          <SectionHeading
            eyebrow="How it works"
            title="From search to stove, in clear steps"
            description="DoorGas keeps the journey simple so you can focus on getting gas, not chasing information."
          />
          <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title}>
                <Card className="h-full" bodyClassName="flex h-full flex-col">
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-800 text-sm font-bold tabular-nums text-white">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <Icon name={step.icon} className="h-6 w-6 text-accent-600" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold tracking-tight text-ink-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-ink-600">
                    {step.description}
                  </p>
                </Card>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-sm leading-6 text-ink-500">
            Prices and availability are set by each business. DoorGas shows the
            details before you pay.
          </p>
        </div>
      </section>

      <section className="border-y border-surface-border bg-surface-raised py-20 sm:py-24">
        <div className="dg-container">
          <SectionHeading
            align="center"
            eyebrow="Built for both sides"
            title="One marketplace, two clear wins"
            description="Customers get clarity and control. Verified gas businesses get a credible storefront and a steady stream of ready-to-order customers."
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <Card className="h-full" bodyClassName="flex h-full flex-col">
              <div className="flex items-center justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                  <Icon name="search" className="h-6 w-6" />
                </span>
                <Badge tone="brand">For customers</Badge>
              </div>
              <h3 className="mt-6 font-display text-2xl font-bold tracking-tight text-ink-950">
                Find gas without the guesswork.
              </h3>
              <ul className="mt-6 space-y-4">
                {[
                  "Compare verified businesses in one place",
                  "See the price per kilogram before ordering",
                  "Follow trusted vendors and reorder easily",
                  "Pay securely and keep digital receipts",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Icon
                      name="check"
                      className="mt-0.5 h-5 w-5 shrink-0 text-success"
                    />
                    <span className="text-sm leading-6 text-ink-700">{item}</span>
                  </li>
                ))}
              </ul>
              <Button href="/register/customer" className="mt-8 self-start">
                Create customer account
              </Button>
            </Card>

            <Card className="h-full" bodyClassName="flex h-full flex-col">
              <div className="flex items-center justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-100 text-accent-700">
                  <Icon name="bag" className="h-6 w-6" />
                </span>
                <Badge tone="accent">For vendors</Badge>
              </div>
              <h3 className="mt-6 font-display text-2xl font-bold tracking-tight text-ink-950">
                Run your gas business online.
              </h3>
              <ul className="mt-6 space-y-4">
                {[
                  "Present a verified, professional business profile",
                  "Manage prices, availability and operating details",
                  "Receive and respond to customer orders",
                  "Build customer loyalty through follows and reviews",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Icon
                      name="check"
                      className="mt-0.5 h-5 w-5 shrink-0 text-success"
                    />
                    <span className="text-sm leading-6 text-ink-700">{item}</span>
                  </li>
                ))}
              </ul>
              <Button
                href="/register/vendor"
                variant="secondary"
                className="mt-8 self-start"
              >
                Register your business
              </Button>
            </Card>
          </div>
        </div>
      </section>

      <FeaturedVendors vendors={featuredVendors} />

      <section className="relative overflow-hidden bg-brand-950 py-20 text-white sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-0 h-80 w-80 rounded-full border border-white/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-brand-800/40 blur-3xl"
        />
        <div className="dg-container relative grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div>
            <span className="inline-flex rounded-pill border border-accent-300/30 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-accent-200">
              Location discovery
            </span>
            <h2 className="mt-6 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Start in Onitsha. Built for every Nigerian city.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-brand-100/80">
              Our first market is Onitsha, Anambra State. The same discovery,
              trust and ordering experience is designed to expand as verified
              businesses join from other cities.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button href="/register/customer" size="lg" variant="secondary">
                Explore availability
              </Button>
              <Link
                href="/register/vendor"
                className="inline-flex h-14 items-center justify-center rounded-xl px-7 text-base font-semibold text-white transition-colors hover:bg-white/10 dg-focus-ring"
              >
                List your business
              </Link>
            </div>
          </div>

          <Card
            className="border-white/15 bg-white/5 text-white shadow-none"
            bodyClassName="p-6 sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">Search area</p>
              <span className="rounded-pill border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white">
                Launch market
              </span>
            </div>
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3">
              <Icon name="pin" className="h-5 w-5 shrink-0 text-accent-300" />
              <span className="text-sm font-medium">Onitsha, Anambra State</span>
            </div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-accent-200">
              Coverage focus
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                "Onitsha North",
                "Onitsha South",
                "Nkpor",
                "Greater Onitsha",
              ].map((area) => (
                <span
                  key={area}
                  className="rounded-pill border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-brand-100/90"
                >
                  {area}
                </span>
              ))}
            </div>
            <p className="mt-6 text-sm leading-7 text-brand-100/70">
              More locations will be added as verified vendors join the
              platform.
            </p>
          </Card>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 py-20 sm:py-24">
        <div className="dg-container grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeading
            eyebrow="FAQ"
            title="Questions, answered."
            description="A few things customers and vendors ask before getting started."
          />
          <div className="divide-y divide-surface-border rounded-panel border border-surface-border bg-surface-raised px-5 sm:px-7">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-ink-900 dg-focus-ring [&::-webkit-details-marker]:hidden sm:text-base">
                  {faq.question}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="h-5 w-5 shrink-0 text-brand-600 transition-transform group-open:rotate-45"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </summary>
                <p className="mt-3 pr-8 text-sm leading-7 text-ink-600">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-24 pb-20 sm:pb-24">
        <div className="dg-container">
          <div className="relative overflow-hidden rounded-panel bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 px-6 py-12 sm:px-10 sm:py-14 lg:px-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent-400/10 blur-3xl"
            />
            <div className="relative grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-300">
                  Get started
                </p>
                <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                  Ready to order gas the simpler way?
                </h2>
                <p className="mt-4 max-w-xl text-base leading-8 text-brand-100/80">
                  Create a customer account to discover verified vendors, or
                  register your gas business and reach customers in Onitsha.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Button href="/register/customer" size="lg" variant="secondary">
                    Create customer account
                  </Button>
                  <a
                    href="mailto:hello@doorgas.ng"
                    className="inline-flex h-14 items-center justify-center rounded-xl border border-white/25 px-7 text-base font-semibold text-white transition-colors hover:bg-white/10 dg-focus-ring"
                  >
                    Email us
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/5 p-6">
                <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-accent-200">
                  Contact DoorGas
                </h3>
                <ul className="mt-5 space-y-4 text-sm text-brand-100/85">
                  <li>
                    <span className="block text-xs uppercase tracking-wider text-brand-200/70">
                      Email
                    </span>
                    <a
                      href="mailto:hello@doorgas.ng"
                      className="rounded-sm font-medium text-white underline decoration-accent-300/60 underline-offset-4 dg-focus-ring"
                    >
                      hello@doorgas.ng
                    </a>
                  </li>
                  <li>
                    <span className="block text-xs uppercase tracking-wider text-brand-200/70">
                      Location
                    </span>
                    Onitsha, Anambra State, Nigeria
                  </li>
                  <li>
                    <span className="block text-xs uppercase tracking-wider text-brand-200/70">
                      Support hours
                    </span>
                    Monday to Saturday, 8:00am to 6:00pm WAT
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
