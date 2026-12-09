import localFont from "next/font/local";

export const fontSans = localFont({
  src: "../../../../packages/ui/src/fonts/plus-jakarta-sans-latin.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-jakarta",
});

export const fontDisplay = localFont({
  src: "../../../../packages/ui/src/fonts/bricolage-grotesque-latin.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-bricolage",
});

export const fontFallback = localFont({
  src: "../../../../packages/ui/src/fonts/noto-sans-latin-ext.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  preload: false,
  variable: "--font-noto-sans",
});
