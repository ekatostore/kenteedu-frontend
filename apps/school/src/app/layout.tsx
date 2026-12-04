import { brand } from "@repo/ui/brand";
import { cn } from "@repo/ui/cn";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { ServiceWorker } from "@/features/pwa/service-worker";
import { Providers } from "@/lib/providers";

import { fontDisplay, fontFallback, fontSans } from "./fonts";

import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: brand.name, template: `%s · ${brand.name}` },
  description: `Your school on ${brand.name}.`,
  applicationName: brand.name,
  robots: { index: false, follow: false, nocache: true },
  // The installed app (P1): app/manifest.ts names it after the school.
  appleWebApp: { capable: true, statusBarStyle: "default" },
  icons: { apple: "/pwa-icon/180" },
};

export const viewport: Viewport = {
  themeColor: "#123b2a",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang={brand.lang}
      className={cn(fontSans.variable, fontDisplay.variable, fontFallback.variable)}
    >
      {/* Extensions such as Grammarly add attributes to <body> before React loads. */}
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
        <ServiceWorker />
      </body>
    </html>
  );
}
