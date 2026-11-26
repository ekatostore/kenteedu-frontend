/** First focusable element on every page: lets keyboard users jump past the header. */
export function SkipLink({ targetId = "main" }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-3 focus:text-label focus:text-accent-foreground focus:shadow-lg"
    >
      Skip to main content
    </a>
  );
}
