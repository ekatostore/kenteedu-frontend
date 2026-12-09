import { env } from "@/config/env";

export const tenantRootDomain = env.NEXT_PUBLIC_TENANT_ROOT_DOMAIN.toLowerCase();

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/;

const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "www",
  "admin",
  "api",
  "app",
  "console",
  "mail",
  "news",
  "status",
  "support",
  "help",
]);

export function isSchoolSlug(value: string): boolean {
  return SLUG_PATTERN.test(value) && !RESERVED_SLUGS.has(value);
}

export function normalizeSchoolAddress(
  input: string,
  rootDomain: string = tenantRootDomain,
): string | null {
  let value = input.trim().toLowerCase();
  if (!value || /\s/.test(value)) return null;

  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  value = value.split(/[/?#]/, 1)[0] ?? "";

  const root = rootDomain.toLowerCase();
  if (value.endsWith(`.${root}`)) {
    value = value.slice(0, -(root.length + 1));
  } else {
    value = value.replace(/:\d+$/, "");
    if (value.includes(".")) value = value.split(".", 1)[0] ?? "";
  }

  return isSchoolSlug(value) ? value : null;
}

export function schoolHost(slug: string, rootDomain: string = tenantRootDomain): string {
  return `${slug}.${rootDomain}`;
}

export function schoolUrl(slug: string, path = "/"): string {
  const { protocol } = new URL(env.NEXT_PUBLIC_SITE_URL);
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${protocol}//${schoolHost(slug)}${suffix}`;
}
