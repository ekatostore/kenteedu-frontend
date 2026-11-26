import { cn } from "@/lib/utils";

const heights = {
  xs: "h-1", // 4px
  sm: "h-1.5", // 6px
  md: "h-2.5", // 10px
  lg: "h-3.5", // 14px — top of hero and CTA band
  xl: "h-7", // 28px — bottom of hero
} as const;

export interface KenteStripeProps {
  variant?: "primary" | "alt";
  size?: keyof typeof heights;
  className?: string;
}

/**
 * The Kente weave band used at the edges of dark sections. Purely decorative.
 * The pattern sits on an oversized inner layer that drifts sideways as the page scrolls
 * (the "weave" in globals.css), without revealing an edge.
 */
export function KenteStripe({ variant = "primary", size = "lg", className }: KenteStripeProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("relative w-full shrink-0 overflow-hidden", heights[size], className)}
    >
      <div
        data-kente-weave={variant}
        className={cn(
          "absolute inset-y-0 -right-24 -left-24",
          variant === "primary" ? "bg-kente" : "bg-kente-alt",
        )}
      />
    </div>
  );
}
