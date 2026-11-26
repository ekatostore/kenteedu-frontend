import { siteConfig } from "./site";

export interface NavLink {
  label: string;
  href: string;
}

export interface NavGroup {
  title: string;
  links: readonly NavLink[];
}

/**
 * Header navigation. Section links (/#…) jump to parts of the home page;
 * the rest are full pages.
 */
export const mainNav: readonly NavLink[] = [
  { label: `Why ${siteConfig.name}`, href: "/#why" },
  { label: "Modules", href: "/modules" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/#faq" },
];

export const primaryCta: NavLink = { label: "Request to join", href: "/request-to-join" };
export const signInLink: NavLink = { label: "School sign in", href: "/sign-in" };

export const footerNav: readonly NavGroup[] = [
  {
    title: "Product",
    links: [
      { label: "Modules", href: "/modules" },
      { label: "Pricing", href: "/pricing" },
      { label: "Security & data", href: "/security" },
      { label: "How onboarding works", href: "/#how-it-works" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Request to join", href: "/request-to-join" },
      { label: "School sign in", href: "/sign-in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of service", href: "/terms" },
      { label: "Privacy notice", href: "/privacy" },
      { label: "Data processing", href: "/data-processing" },
    ],
  },
];

/** True when `href` is the current page (section links on the home page never are). */
export function isCurrentPage(pathname: string, href: string): boolean {
  if (href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
