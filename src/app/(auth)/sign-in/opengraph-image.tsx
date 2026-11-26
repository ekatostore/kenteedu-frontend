import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og/image";

export const alt = "Sign in to your school.";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderOgImage({
    eyebrow: "School sign in",
    title: "Sign in to your school.",
    subtitle: "For head teachers, staff, parents and students.",
  });
}
