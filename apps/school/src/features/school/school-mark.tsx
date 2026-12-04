import { cn } from "@repo/ui/cn";

/**
 * The school's logo, or its first letter on gold when it has none (03/02, the sidebar).
 * The logo comes from the API through this site's /api, so it's same-origin.
 */
export function SchoolMark({
  name,
  initial,
  logoUrl,
  size = "md",
  className,
}: {
  name: string;
  initial?: string;
  logoUrl?: string | null;
  size?: "md" | "lg";
  className?: string;
}) {
  const box =
    size === "lg" ? "size-16 rounded-2xl text-display-md" : "size-11 rounded-xl text-title";
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- the logo is served by the API
      <img
        src={logoUrl}
        alt=""
        className={cn(box, "shrink-0 bg-surface-raised object-contain", className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        box,
        "flex shrink-0 items-center justify-center bg-accent font-display font-bold text-accent-foreground",
        className,
      )}
    >
      {(initial || name.slice(0, 1)).toUpperCase()}
    </span>
  );
}
