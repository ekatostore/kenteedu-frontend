import { deliveryLine, percent, type NewsletterStats } from "../lib/newsletter";

import { StatCard } from "./stat-card";

/** The four headline figures on a sent newsletter, and what happened to the rest. */
export function NewsletterFigures({
  stats,
  tracking,
}: {
  stats: NewsletterStats;
  /** Off when Resend's webhook isn't set up: opens and clicks can't be known. */
  tracking: boolean;
}) {
  const n = (value: number) => value.toLocaleString("en-GB");
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Sent" value={n(stats.sent)} detail={deliveryLine(stats)} bar="ink" />
        <StatCard
          label="Opened"
          value={tracking ? percent(stats.open_rate) : "—"}
          detail={tracking ? `${n(stats.opened)} people` : "Tracking isn’t set up"}
          bar="green"
        />
        <StatCard
          label="Clicked"
          value={tracking ? percent(stats.click_rate) : "—"}
          detail={tracking ? `${n(stats.clicked)} people` : "Tracking isn’t set up"}
          bar="gold"
        />
        <StatCard
          label="Unsubscribed"
          value={n(stats.unsubscribed)}
          detail={
            stats.complained ? `${n(stats.complained)} marked it as spam` : "None marked it as spam"
          }
          bar="red"
        />
      </div>
      {tracking && (
        <p className="font-sans text-caption text-muted">
          Opens are counted when an email’s pictures load, so some mail apps (Apple Mail’s privacy
          protection, for one) count every email as opened and others never do. Clicks are exact.
        </p>
      )}
    </div>
  );
}

export function TopLinks({ links }: { links: { url: string; clicks: number }[] }) {
  if (links.length === 0) {
    return <p className="font-sans text-body-sm text-muted">No clicks yet.</p>;
  }
  const most = Math.max(...links.map((link) => link.clicks), 1);
  return (
    <ol className="flex flex-col gap-3">
      {links.map((link) => (
        <li key={link.url} className="flex flex-col gap-1 font-sans text-body-sm">
          <div className="flex items-baseline justify-between gap-3">
            {/* Only web addresses become links; anything else is shown as text. */}
            {/^https?:\/\//i.test(link.url) ? (
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer noopener"
                className="min-w-0 truncate text-ink underline"
              >
                {link.url}
              </a>
            ) : (
              <span className="min-w-0 truncate text-ink">{link.url}</span>
            )}
            <span className="shrink-0 font-bold text-ink tabular-nums">
              {link.clicks.toLocaleString("en-GB")}
            </span>
          </div>
          <span aria-hidden="true" className="h-1.5 rounded-full bg-surface-sunken">
            <span
              className="block h-full rounded-full bg-accent"
              style={{ width: `${Math.round((link.clicks / most) * 100)}%` }}
            />
          </span>
        </li>
      ))}
    </ol>
  );
}
