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
  formatDetection: { telephone: false, email: false, address: false },
  ...(isProduction ? {} : { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  themeColor: "#123b2a",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang={siteConfig.lang}
      data-scroll-behavior="smooth"
      className={cn(fontSans.variable, fontDisplay.variable, fontFallback.variable)}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        {children}
        {!isProduction && <HydrationMarker />}
      </body>
    </html>
  );
}
