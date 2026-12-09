const PUBLIC_PATHS = [
  "/sign-in",
  "/forgot-password",
  "/reset-password",
  "/accept-invitation",
  "/support/enter",
];

export const HOME = "/dashboard";

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return HOME;
  }
  const pathname = value.split(/[?#]/, 1)[0] ?? "";
  if (pathname === "/" || isPublicPath(pathname)) return HOME;
  return value;
}

export function signInPath(next?: string, { ended = false }: { ended?: boolean } = {}): string {
  const params = new URLSearchParams();
  const target = safeNext(next);
  if (target !== HOME) params.set("next", target);
  if (ended) params.set("ended", "1");
  const query = params.toString();
  return query ? `/sign-in?${query}` : "/sign-in";
}

export function afterSignIn(redirectTo: string, next: string | null): string {
  if (redirectTo === "/setup") return "/setup";
  const target = safeNext(next);
  return target === HOME ? safeNext(redirectTo) : target;
}
