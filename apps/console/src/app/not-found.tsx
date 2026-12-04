import { Button } from "@repo/ui/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface p-6 text-center">
      <p className="font-sans text-eyebrow text-muted uppercase">Not found</p>
      <h1 className="text-display-lg">There’s nothing at this address</h1>
      <Button asChild variant="outline">
        <Link href="/">Back to the overview</Link>
      </Button>
    </main>
  );
}
