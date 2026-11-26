import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { CheckItem } from "../components/check-item";
import { SectionHeading } from "../components/section-heading";
import {
  AccountsScreen,
  HeadTeacherScreen,
  ParentScreen,
  TeacherScreen,
} from "../components/tour-screens";
import { TourTabs } from "../components/tour-tabs";
import { tourStops, type TourId, type TourStop } from "../content/tour";

const screens: Record<TourId, (props: { description: string }) => ReactNode> = {
  head: HeadTeacherScreen,
  teacher: TeacherScreen,
  accounts: AccountsScreen,
  parent: ParentScreen,
};

/** One moment from the role's day, floating over the stage. Decorative: the copy says it. */
function HighlightCard({ stop }: { stop: TourStop }) {
  const Icon = stop.highlight.icon;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute z-10 hidden items-center gap-3 rounded-2xl bg-surface-raised py-3 pr-5 pl-3 text-ink shadow-[0_20px_40px_-16px_rgb(0_0_0/0.55)] ring-1 ring-black/5 sm:flex",
        stop.device === "phone" ? "top-20 left-4 lg:left-6" : "right-6 -bottom-5 lg:right-10",
      )}
    >
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success-ink">
        <Icon className="size-5" />
      </span>
      <span className="flex flex-col">
        <span className="text-label font-bold">{stop.highlight.title}</span>
        <span className="text-caption text-muted">{stop.highlight.detail}</span>
      </span>
    </div>
  );
}

function TourPanel({ stop, index }: { stop: TourStop; index: number }) {
  const Screen = screens[stop.id];
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-16">
      <div className="flex flex-col gap-5">
        <p className="inline-flex items-center gap-2 text-eyebrow text-success uppercase">
          <span className="inline-flex size-6 items-center justify-center rounded-full bg-brand text-micro text-accent tabular-nums">
            {index + 1}
          </span>
          For the {stop.label.toLowerCase()}
        </p>
        <h3 className="text-display-lg">{stop.title}</h3>
        <p className="text-lead text-muted">{stop.description}</p>
        <ul className="flex flex-col gap-3 border-t border-line pt-5">
          {stop.points.map((point) => (
            <CheckItem key={point}>{point}</CheckItem>
          ))}
        </ul>
      </div>

      {/* Stage: brand panel with soft light, a Kente edge and a dotted grid. */}
      <div
        data-surface="dark"
        className={cn(
          "relative isolate flex items-center justify-center rounded-[2rem] bg-brand",
          stop.device === "phone"
            ? "px-6 pt-12 pb-10 sm:py-14"
            : "px-4 pt-12 pb-10 sm:px-10 sm:pb-14",
        )}
      >
        <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden rounded-[2rem]">
          <div className="absolute inset-x-0 top-0 h-2 bg-kente" />
          <div className="absolute -top-28 -right-20 size-80 rounded-full bg-accent/25 blur-3xl" />
          <div className="absolute -bottom-36 -left-24 size-96 rounded-full bg-[#2f8a5b]/45 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:20px_20px]" />
        </div>
        <Screen description={stop.screenDescription} />
        <HighlightCard stop={stop} />
      </div>
    </div>
  );
}

/** "See it in action": one tab per role, each with a mock-up of that role's screen. */
export function ProductTour() {
  return (
    <section id="tour" aria-labelledby="tour-title" className="bg-surface-muted py-section">
      <div className="container-page flex flex-col gap-10">
        <SectionHeading
          id="tour-title"
          align="center"
          eyebrow="See it in action"
          title="Built around the way your school works."
          lead="Everyone gets a simple view of their own. Choose a role to see what they see."
        />
        <TourTabs
          label="Choose a role"
          items={tourStops.map((stop, index) => {
            const Icon = stop.icon;
            return {
              id: stop.id,
              label: stop.label,
              icon: <Icon aria-hidden="true" />,
              panel: <TourPanel stop={stop} index={index} />,
            };
          })}
        />
      </div>
    </section>
  );
}
