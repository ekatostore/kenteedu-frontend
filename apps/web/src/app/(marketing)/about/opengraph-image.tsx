import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = "Built in Ghana, for Ghanaian schools.";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderOgImage({
    eyebrow: "About us",
    title: "Built in Ghana, for Ghanaian schools.",
    subtitle: "One simple system for your school — and a team that sets it up for you.",
  });
}
