import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

import { KenteStripe } from "@repo/ui/kente-stripe";

const sidebarBars = [80, 60, 70, 55, 75, 50, 65, 60];

const stats = [
  { label: "Students", value: "1,248" },
  { label: "Present", value: "96.4%" },
  { label: "Fees", value: "78%" },
];

const attendance = [
  { label: "KG", percent: 94, tone: "bg-success" },
  { label: "Primary", percent: 97, tone: "bg-success" },
  { label: "JHS", percent: 95, tone: "bg-accent" },
];

/**
 * The hero's product collage — a head teacher's dashboard and the parent app — built in
 * HTML/CSS rather than as screenshots, so it is sharp at any size and weighs almost nothing.
 * It is exposed as a single image with a text description; the inner text is not read twice.
 */
export function ProductPreview({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label={`Preview of ${siteConfig.name}: a head teacher’s dashboard showing 1,248 students, 96.4% attendance and 78% of fees collected, next to the parent app showing a fee balance of GH₵ 450.00 with a Pay with MoMo button.`}
      className={cn("relative min-h-[27.5rem] w-full select-none", className)}
    >
      {/* Dashboard */}
      <div className="absolute top-5 right-0 bottom-0 left-7.5 flex overflow-hidden rounded-2xl bg-surface shadow-xl">
        <div className="flex w-30 shrink-0 flex-col gap-2.5 bg-brand px-3 pb-4">
          <KenteStripe size="sm" className="-mx-3 mb-2 w-auto" />
          {sidebarBars.map((width, index) => (
            <span
              key={index}
              className={cn("h-2.5 rounded-full", index === 0 ? "bg-on-dark/50" : "bg-on-dark/20")}
              style={{ width: `${width}%` }}
            />
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 p-4.5">
          <div className="relative overflow-hidden rounded-xl bg-ink px-4 pt-4 pb-6 text-surface">
            <span className="block text-[0.625rem] tracking-wider text-on-dark-muted">MONDAY</span>
            <span className="block font-display text-[1.25rem] font-semibold">
              Akwaaba, Madam Owusu.
            </span>
            <KenteStripe variant="alt" size="md" className="absolute inset-x-0 bottom-0 h-2" />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-line bg-surface-raised p-2.5"
              >
                <span className="block text-[0.625rem] text-muted">{stat.label}</span>
                <span className="block font-display text-[1.25rem] font-semibold tabular-nums">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface-raised p-3">
            {attendance.map((row) => (
              <div key={row.label} className="flex items-center gap-2 text-[0.6875rem]">
                <span className="w-17.5 shrink-0">{row.label}</span>
                <span className="h-1.5 flex-1 rounded-full bg-surface-muted">
                  <span
                    className={cn("block h-full rounded-full", row.tone)}
                    style={{ width: `${row.percent}%` }}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Parent app */}
      <div className="absolute -bottom-2.5 left-0 w-47.5 rounded-4xl bg-ink-deep p-1.75 shadow-xl">
        <div className="overflow-hidden rounded-[1.375rem] bg-surface">
          <div className="relative bg-brand px-3 pt-4.5 pb-3 font-display text-[0.9375rem] font-semibold text-white">
            Efua is in school
            <KenteStripe size="xs" className="absolute inset-x-0 bottom-0" />
          </div>
          <div className="flex flex-col gap-2 p-2.5">
            <div className="rounded-lg bg-ink p-2.5 text-surface">
              <span className="block text-[0.5625rem] text-on-dark-muted">Fees balance</span>
              <span className="block font-display text-[1.0625rem] font-semibold tabular-nums">
                GH₵ 450.00
              </span>
              <span className="mt-1.5 block rounded-md bg-accent py-1.5 text-center text-[0.625rem] font-bold text-accent-foreground">
                Pay with MoMo
              </span>
            </div>
            <div className="rounded-md border border-line bg-surface-raised p-2 text-[0.625rem]">
              <span className="block font-bold">Term 1 results</span>
              <span className="block text-muted">Average 84.8 · 3rd</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
