import { redirect } from "next/navigation";

/** The list lives at /onboarding; this address only exists because requests sit under it. */
export default function Page() {
  redirect("/onboarding");
}
