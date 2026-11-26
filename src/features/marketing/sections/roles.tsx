import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";

import { CheckItem } from "../components/check-item";
import { SectionHeading } from "../components/section-heading";
import { roles, type RoleTone } from "../content/home";

const toneStyles: Record<RoleTone, { card: string; icon: string; dark: boolean }> = {
  brand: { card: "bg-brand text-white", icon: "text-accent", dark: true },
  accent: { card: "bg-accent text-accent-foreground", icon: "text-success-ink", dark: false },
  ink: { card: "bg-ink text-white", icon: "text-accent", dark: true },
  cream: { card: "bg-surface-muted text-ink", icon: "text-success", dark: false },
};

export function Roles() {
  return (
    <section aria-labelledby="roles-title" className="pb-16 md:pb-24">
      <div className="container-page flex flex-col gap-9">
        <SectionHeading
          id="roles-title"
          eyebrow="Made for everyone in your school"
          title="One system, four views."
        />

        <Reveal as="ul" stagger className="grid gap-4.5 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((role) => {
            const tone = toneStyles[role.tone];
            return (
              <li
                key={role.title}
                data-surface={tone.dark ? "dark" : undefined}
                className={cn("flex flex-col gap-3.5 rounded-2xl p-6 sm:p-7", tone.card)}
              >
                <h3 className="text-display-md">{role.title}</h3>
                <ul className="flex flex-col gap-2.5 text-body-sm">
                  {role.points.map((point) => (
                    <CheckItem key={point} iconClassName={tone.icon}>
                      {point}
                    </CheckItem>
                  ))}
                </ul>
              </li>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
