import { renderIcon, type IconVariant } from "@/lib/og/image";

/** PNG icons for the web app manifest and structured data, generated once at build time. */
const icons: Record<string, { size: number; variant: IconVariant }> = {
  "icon-192.png": { size: 192, variant: "rounded" },
  "icon-512.png": { size: 512, variant: "rounded" },
  "maskable-512.png": { size: 512, variant: "maskable" },
};

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(icons).map((name) => ({ name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const icon = icons[name];
  if (!icon) return new Response("Not found", { status: 404 });
  return renderIcon(icon.size, icon.variant);
}
