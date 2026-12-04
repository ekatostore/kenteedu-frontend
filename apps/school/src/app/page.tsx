import { redirect } from "next/navigation";

/** The school's address on its own opens the dashboard (or sign-in, when nobody is signed in). */
export default function Page() {
  redirect("/dashboard");
}
