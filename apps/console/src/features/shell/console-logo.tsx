import { brand } from "@repo/ui/brand";
import { cn } from "@repo/ui/cn";

export interface ConsoleLogoProps {
  /** "card": on the white sign-in card (01). "sidebar": on the dark sidebar (02). */
  placement: "card" | "sidebar";
  className?: string;
}

/** Gold tile with the initial, the product name and "Platform console". */
export function ConsoleLogo({ placement, className }: ConsoleLogoProps) {
  const onCard = placement === "card";
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-accent font-display font-bold text-accent-foreground",
          onCard ? "size-11 text-title" : "size-10 text-body",
        )}
      >
        {brand.name.charAt(0).toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span
          className={cn(
            "font-display font-semibold",
            onCard ? "text-display-md text-ink" : "text-title text-white",
          )}
        >
          {brand.name}
        </span>
        <span
          className={cn(
            "font-sans text-micro font-bold tracking-[0.12em] uppercase",
            onCard ? "text-muted" : "text-accent",
          )}
        >
          {onCard ? "Platform console · Staff only" : "Platform console"}
        </span>
      </span>
    </div>
  );
}
