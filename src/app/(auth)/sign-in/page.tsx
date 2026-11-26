import { siteConfig } from "@/config/site";
import { SignInFlow } from "@/features/auth/sign-in-flow";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "School sign in",
  path: "/sign-in",
  description: `Sign in to your school’s ${siteConfig.name} account. For head teachers, staff, parents and students.`,
});

export default function SignInPage() {
  return <SignInFlow />;
}
