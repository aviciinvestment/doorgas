import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/site-settings";

import "./globals.css";

const skipLinkCss = `.dg-skip-link{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.dg-skip-link:focus{position:fixed;top:1rem;left:1rem;z-index:100;width:auto;height:auto;margin:0;overflow:visible;clip:auto;padding:.5rem .875rem;border-radius:.5rem;background:#104654;color:#fff;font-size:.875rem;font-weight:600}`;

export const metadata: Metadata = {
  title: {
    default: "DoorGas | Verified cooking gas in Onitsha",
    template: "%s | DoorGas",
  },
  description:
    "Discover verified cooking gas businesses in Onitsha, compare prices, follow the vendors you trust and order securely for delivery.",
  applicationName: "DoorGas",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [user, settings] = await Promise.all([getCurrentUser(), getSiteSettings()]);

  return (
    <html lang="en-NG">
      <head>
        <style dangerouslySetInnerHTML={{ __html: skipLinkCss }} />
      </head>
      <body className="bg-surface-base text-ink-900">
        <a href="#main-content" className="dg-skip-link dg-focus-ring">
          Skip to content
        </a>
        <SiteHeader user={user} />
        <div id="main-content" className="min-h-[60vh] dg-enter">
          {children}
        </div>
        <SiteFooter user={user} settings={settings} />
      </body>
    </html>
  );
}
