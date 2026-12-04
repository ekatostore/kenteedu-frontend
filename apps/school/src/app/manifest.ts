import { brand } from "@repo/ui/brand";
import type { MetadataRoute } from "next";

import { schoolBrand } from "@/lib/school-brand";

/**
 * The installed app (P1): "Add to Home Screen" / "Install". Named after the school whose
 * address this is, so a parent with children at two schools gets two apps.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const school = await schoolBrand();
  const name = school?.name ?? brand.name;
  return {
    id: "/",
    name,
    short_name: name.length > 12 ? (name.split(/\s+/)[0] ?? name).slice(0, 12) : name,
    description: `${name} on ${brand.name}`,
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f7f3ea",
    theme_color: school?.primary ?? "#123b2a",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Take attendance", url: "/attendance" },
      { name: "Gradebook", url: "/exams/gradebook" },
      { name: "Notifications", url: "/notifications" },
    ],
  };
}
