import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

/** Web app manifest for the marketing site (the school app will get its own). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name} — ${siteConfig.tagline}`,
    short_name: siteConfig.name,
    description: siteConfig.description,
    lang: siteConfig.lang,
    start_url: "/",
    scope: "/",
    display: "browser",
    background_color: "#fbf6ea", // --color-surface
    theme_color: "#123b2a", // --color-brand
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
