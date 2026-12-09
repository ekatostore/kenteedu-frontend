import { cn } from "../lib/cn";

export interface FilterChip<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface FilterChipsProps<T extends string> {
  label: string;
  chips: readonly FilterChip<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function FilterChips<T extends string>({
  label,
  chips,
  value,
  onChange,
  className,
}: FilterChipsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="filter-chips"
      className={cn("flex flex-wrap gap-2", className)}
    >
      {chips.map((chip) => {
        const pressed = chip.value === value;
        return (
          <button
            key={chip.value}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(chip.value)}
            className={cn(
              "hover-tint inline-flex min-h-11 items-center rounded-full border px-4 font-sans text-label font-bold whitespace-nowrap",
              pressed
                ? "border-brand bg-brand text-brand-foreground [--tint:rgb(255_255_255/0.12)]"
                : "border-field bg-surface-raised text-ink",
            )}
          >
            {chip.count === undefined ? chip.label : `${chip.label} (${chip.count})`}
          </button>
        );
      })}
    </div>
  );
}
