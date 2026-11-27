import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteHeader } from "@/components/marketing/SiteHeader";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "DoorGas | Verified cooking gas in Onitsha",
    template: "%s | DoorGas",
  },
  description:
    "Discover verified cooking gas businesses in Onitsha, compare prices, follow the vendors you trust and order securely for delivery.",
  applicationName: "DoorGas",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en-NG">
      <body className="bg-surface-base text-ink-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white dg-focus-ring"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main-content" className="min-h-[60vh]">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
