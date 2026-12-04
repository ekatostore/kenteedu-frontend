/**
 * Where to go after signing in. Only paths on this site are accepted ("/schools"), never
 * another address ("//evil.example", "https://…"), so a link can't bounce staff elsewhere.
 */
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/";
  }
  if (value.startsWith("/sign-in") || value.startsWith("/setup")) return "/";
  return value;
}

export function signInPath(next?: string, { ended = false }: { ended?: boolean } = {}): string {
  const params = new URLSearchParams();
  const target = safeNext(next);
  if (target !== "/") params.set("next", target);
  if (ended) params.set("ended", "1");
  const query = params.toString();
  return query ? `/sign-in?${query}` : "/sign-in";
}
