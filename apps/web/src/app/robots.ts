import type { MetadataRoute } from "next";

import { isProduction } from "@/config/env";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (!isProduction) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/specimen"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
