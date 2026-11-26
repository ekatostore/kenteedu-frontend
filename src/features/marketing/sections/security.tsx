import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";

import { SectionHeading } from "../components/section-heading";
import { securityPoints } from "../content/home";

export function Security() {
  return (
    <section aria-labelledby="security-title" className="py-section">
      <div className="container-page grid items-center gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col items-start gap-6">
          <SectionHeading
            id="security-title"
            eyebrow="Security & data"
            title="Your records are safe with us."
            lead="Student records are sensitive. We treat them that way."
          />
          <Button asChild variant="outline">
            <Link href="/security">
              How we protect your data
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <Reveal as="ul" stagger className="grid gap-3.5 sm:grid-cols-2">
          {securityPoints.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="flex flex-col gap-2 rounded-xl border border-line bg-surface-raised p-5"
            >
              <Icon aria-hidden="true" className="size-5.5 text-success" />
              <h3 className="font-sans text-body font-bold">{title}</h3>
              <p className="text-body-sm text-muted">{body}</p>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
