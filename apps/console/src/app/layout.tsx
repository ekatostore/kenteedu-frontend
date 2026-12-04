import { brand } from "@repo/ui/brand";
import { cn } from "@repo/ui/cn";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { Providers } from "@/lib/providers";

import { fontDisplay, fontFallback, fontSans } from "./fonts";

import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: `${brand.name} platform console`, template: `%s · ${brand.name} console` },
  description: "Staff only.",
  applicationName: `${brand.name} console`,
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  themeColor: "#16150f",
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
      </body>
    </html>
  );
}
