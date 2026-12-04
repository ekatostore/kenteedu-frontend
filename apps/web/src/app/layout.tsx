import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { HydrationMarker } from "@/components/layout/hydration-marker";
import { isProduction } from "@/config/env";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

import { fontDisplay, fontFallback, fontSans } from "./fonts";

import "@/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: siteConfig.locale,
  },
  twitter: { card: "summary_large_image" },
  // We add phone links ourselves; stop iOS turning every number (fees, counts) into a link.
  formatDetection: { telephone: false, email: false, address: false },
  // Preview and local builds must never be indexed.
  ...(isProduction ? {} : { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  themeColor: "#123b2a", // --color-brand (browser UI on Android)
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang={siteConfig.lang}
      // Lets Next.js switch off CSS smooth scrolling while it scrolls for a route change.
      data-scroll-behavior="smooth"
      className={cn(fontSans.variable, fontDisplay.variable, fontFallback.variable)}
    >
      {/* Extensions such as Grammarly add attributes to <body> before React loads. */}
      <body suppressHydrationWarning>
        {children}
        {!isProduction && <HydrationMarker />}
      </body>
    </html>
  );
}
