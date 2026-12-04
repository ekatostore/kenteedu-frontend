import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = "Simple pricing per student.";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderOgImage({
    eyebrow: "Pricing",
    title: "Simple pricing per student.",
    subtitle: "Pay per term or per year. Onboarding, training and SMS credits included.",
  });
}
