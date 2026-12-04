import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = "Everything your school runs on, in one place.";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderOgImage({
    eyebrow: "Modules",
    title: "Everything your school runs on, in one place.",
    subtitle:
      "Students, attendance, exams and report cards — plus fees, transport and more when you need them.",
  });
}
