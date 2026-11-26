import { siteConfig } from "@/config/site";
import { Reveal } from "@/components/motion/reveal";

import { SectionHeading } from "../components/section-heading";
import { benefits } from "../content/home";

export function Benefits() {
  return (
    <section id="why" aria-labelledby="why-title" className="py-section">
      <div className="container-page flex flex-col gap-10 md:gap-12">
        <SectionHeading
          id="why-title"
          align="center"
          eyebrow={`Why schools choose ${siteConfig.name}`}
          title="Less paperwork. More teaching."
          lead="Replace registers, spreadsheets and scattered WhatsApp groups with one system everyone in your school can use."
        />

        <Reveal as="ul" stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-6 sm:p-7"
            >
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-brand text-accent">
                <Icon aria-hidden="true" className="size-5.5" />
              </span>
              <h3 className="text-display-md">{title}</h3>
              <p className="text-body-sm text-muted">{body}</p>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
