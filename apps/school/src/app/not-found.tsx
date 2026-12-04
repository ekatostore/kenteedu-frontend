import { Button } from "@repo/ui/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface p-6 text-center">
      <p className="font-sans text-eyebrow text-muted uppercase">Error 404</p>
      <h1 className="text-display-lg">We can’t find that page</h1>
      <Button asChild variant="outline">
        <Link href="/dashboard">Go to dashboard</Link>
      </Button>
    </main>
  );
}
