import { redirect } from "next/navigation";

/** The API's close-term checks link here; report cards live at /report-cards. */
export default function Page() {
  redirect("/report-cards");
}
