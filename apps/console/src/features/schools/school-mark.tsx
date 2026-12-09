import { cn } from "@repo/ui/cn";

export function SchoolMark({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const letter = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg bg-brand font-display font-bold text-accent",
        size === "lg" ? "size-16 rounded-xl text-display-lg" : "size-10 text-title",
      )}
    >
      {letter}
    </span>
  );
}
