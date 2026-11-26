import { PageHero } from "@/components/layout/page-hero";
import { WhatHappensNext } from "@/features/join-request/components/what-happens-next";
import { JoinForm } from "@/features/join-request/join-form";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Request to join",
  path: "/request-to-join",
  description:
    "Tell us about your school in about three minutes. Our onboarding team will call you within one working day and set everything up for you.",
});

export default function RequestToJoinPage() {
  return (
    <>
      <PageHero
        eyebrow="Request to join"
        title="Bring your school on board"
        lead="Tell us about your school. Our onboarding team will contact you within one working day."
      />
      <div className="container-page pt-8 pb-16 md:pt-10 md:pb-24">
        <JoinForm aside={<WhatHappensNext />} />
      </div>
    </>
  );
}
