import { Disclosure } from "@/components/ui/disclosure";
import { Reveal } from "@/components/motion/reveal";

import { SectionHeading } from "../components/section-heading";
import type { Faq as FaqItem } from "../content/faqs";

export interface FaqProps {
  items: readonly FaqItem[];
  id?: string;
  title?: string;
  eyebrow?: string;
}

/** FAQ list on native <details>: zero JavaScript, and answers stay indexable. */
export function Faq({
  items,
  id = "faq",
  title = "Frequently asked questions",
  eyebrow = "Questions",
}: FaqProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="py-section">
      <div className="container-page">
        <div className="mx-auto flex max-w-[50rem] flex-col gap-8">
          <SectionHeading id={`${id}-title`} align="center" eyebrow={eyebrow} title={title} />
          <Reveal stagger className="flex flex-col gap-3">
            {items.map((item, index) => (
              <Disclosure key={item.question} summary={item.question} open={index === 0}>
                <p>{item.answer}</p>
              </Disclosure>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
