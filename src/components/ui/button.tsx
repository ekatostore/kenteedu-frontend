import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps, MouseEvent } from "react";

import { cn } from "@/lib/utils";

import { Spinner } from "./spinner";

export const buttonVariants = cva(
  [
    "hover-tint inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden font-bold whitespace-nowrap no-underline select-none",
    // Press feedback: transform only. Colour changes come from the opacity-only tint.
    "transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100",
    "disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:cursor-not-allowed",
    "[&_svg]:pointer-events-none [&_svg]:size-[1.125em] [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        /** Gold — the main call to action. */
        primary: "bg-accent text-accent-foreground",
        /** Deep green — strong secondary action on light surfaces. */
        brand: "bg-brand text-brand-foreground [--tint:rgb(255_255_255/0.12)]",
        /** White with a border — quiet action on light surfaces. */
        outline: "border border-field bg-surface-raised text-ink",
        /** Outline for dark (brand/ink) surfaces. */
        "outline-on-dark":
          "border-[1.5px] border-white/50 bg-transparent text-white [--tint:rgb(255_255_255/0.1)]",
        ghost: "bg-transparent text-ink",
        "ghost-on-dark": "bg-transparent text-white [--tint:rgb(255_255_255/0.1)]",
        danger: "bg-danger text-white [--tint:rgb(255_255_255/0.12)]",
      },
      size: {
        sm: "min-h-10 rounded-md px-3.5 text-label",
        md: "min-h-12 rounded-lg px-5 text-body-sm",
        lg: "min-h-[3.375rem] rounded-lg px-6 text-body",
        icon: "size-11 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a Next.js `<Link>`) with button styles. */
  asChild?: boolean;
  /**
   * Shows a spinner and blocks repeat clicks. The button stays focusable
   * (aria-disabled, not disabled) so keyboard and screen-reader users keep their place.
   */
  loading?: boolean;
  /** Text shown while loading, e.g. "Sending…". Defaults to the children. */
  loadingText?: string;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  loadingText,
  type,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);

  if (asChild) {
    return (
      <Slot.Root data-slot="button" className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      data-slot="button"
      type={type ?? "button"}
      className={classes}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={handleClick}
      {...props}
    >
      {loading ? (
        <>
          <Spinner />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
