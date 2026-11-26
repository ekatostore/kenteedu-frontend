import type { MetadataRoute } from "next";

import { isProduction } from "@/config/env";
import { absoluteUrl } from "@/lib/seo";

/** Production: crawl everything public. Previews and local builds: crawl nothing. */
export default function robots(): MetadataRoute.Robots {
  if (!isProduction) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/specimen"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
