/**
 * Newsletter content, shared by the school app and the console: the blocks, the checks the
 * API makes (backend apps/newsletters/blocks.py) and the figures on a report. Pure.
 */

export type BlockType = "heading" | "text" | "image" | "button" | "divider";

export interface Block {
  id: string;
  type: BlockType;
  text?: string;
  image?: string;
  alt?: string;
  caption?: string;
  link?: string;
  label?: string;
  url?: string;
}

export interface NewsletterImage {
  id?: string;
  url: string;
  width: number;
  height: number;
}

export const BLOCK_TYPES: { type: BlockType; label: string }[] = [
  { type: "heading", label: "Heading" },
  { type: "text", label: "Text" },
  { type: "image", label: "Picture" },
  { type: "button", label: "Button" },
  { type: "divider", label: "Divider" },
];

export const LIMITS = {
  blocks: 60,
  heading: 150,
  text: 5000,
  alt: 150,
  caption: 200,
  label: 40,
  url: 1000,
  subject: 150,
  preheader: 150,
} as const;

export const MAX_TEST_ADDRESSES = 5;
export const MAX_SCHEDULE_DAYS = 90;
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const TYPES = new Set<string>(BLOCK_TYPES.map((item) => item.type));

/** A fresh block with an id no other block has. */
export function newBlock(type: BlockType, existing: readonly Block[]): Block {
  const taken = new Set(existing.map((block) => block.id));
  let n = existing.length + 1;
  while (taken.has(`b${n}`)) n += 1;
  const id = `b${n}`;
  switch (type) {
    case "heading":
    case "text":
      return { id, type, text: "" };
    case "image":
      return { id, type, image: "", alt: "", caption: "", link: "" };
    case "button":
      return { id, type, label: "", url: "" };
    default:
      return { id, type };
  }
}

export function addBlock(blocks: readonly Block[], type: BlockType, at = blocks.length): Block[] {
  const next = [...blocks];
  next.splice(at, 0, newBlock(type, blocks));
  return next;
}

export function moveBlock(blocks: readonly Block[], index: number, by: -1 | 1): Block[] {
  const to = index + by;
  if (index < 0 || to < 0 || to >= blocks.length) return [...blocks];
  const next = [...blocks];
  const [moved] = next.splice(index, 1);
  if (moved) next.splice(to, 0, moved);
  return next;
}

export function removeBlock(blocks: readonly Block[], index: number): Block[] {
  return blocks.filter((_, at) => at !== index);
}

export function changeBlock(blocks: readonly Block[], index: number, patch: Partial<Block>) {
  return blocks.map((block, at) => (at === index ? { ...block, ...patch } : block));
}

/** The blocks the API sent, tidied (unknown kinds dropped). */
export function blocksFrom(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return [];
  const blocks: Block[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const value = item as Record<string, unknown>;
    if (typeof value.type !== "string" || !TYPES.has(value.type)) continue;
    const block: Block = {
      id: typeof value.id === "string" && value.id ? value.id : `b${blocks.length + 1}`,
      type: value.type as BlockType,
    };
    for (const key of ["text", "image", "alt", "caption", "link", "label", "url"] as const) {
      if (typeof value[key] === "string") block[key] = value[key] as string;
    }
    blocks.push(block);
  }
  return blocks;
}

/** What the API accepts as a link: a full web address or mailto:. */
export function goodUrl(url: string): boolean {
  return /^(https?:\/\/[^\s/]+\S*|mailto:[^\s@]+@[^\s@]+)$/.test(url.trim());
}

export type BlockProblems = Record<string, Partial<Record<keyof Block, string>>>;

/** The API's checks, per block id. `sending`: empty blocks count as problems too. */
export function blockProblems(blocks: readonly Block[], sending: boolean): BlockProblems {
  const found: BlockProblems = {};
  const note = (block: Block, key: keyof Block, message: string) => {
    found[block.id] = { ...found[block.id], [key]: message };
  };
  for (const block of blocks) {
    const text = (block.text ?? "").trim();
    if (block.type === "heading" || block.type === "text") {
      const limit = block.type === "heading" ? LIMITS.heading : LIMITS.text;
      const name = block.type === "heading" ? "Heading" : "Text";
      if (text.length > limit) note(block, "text", `${name} can be up to ${limit} characters.`);
      else if (sending && !text)
        note(block, "text", `Add the ${name.toLowerCase()}, or remove this block.`);
    } else if (block.type === "button") {
      const label = (block.label ?? "").trim();
      const url = (block.url ?? "").trim();
      if (label.length > LIMITS.label)
        note(block, "label", `Button text can be up to ${LIMITS.label} characters.`);
      else if (sending && !label)
        note(block, "label", "Add the button text, or remove this block.");
      if (url && !goodUrl(url))
        note(block, "url", "Use a full web address (https://…) or mailto:.");
      else if (sending && !url) note(block, "url", "Add the link, or remove this block.");
    } else if (block.type === "image") {
      const link = (block.link ?? "").trim();
      if (sending && !block.image) note(block, "image", "Upload a picture, or remove this block.");
      if (link && !goodUrl(link)) note(block, "link", "Use a full web address (https://…).");
      if ((block.alt ?? "").length > LIMITS.alt)
        note(block, "alt", `Description can be up to ${LIMITS.alt} characters.`);
      if ((block.caption ?? "").length > LIMITS.caption)
        note(block, "caption", `Caption can be up to ${LIMITS.caption} characters.`);
    }
  }
  return found;
}

/** The API's field errors ("blocks": [{}, {"text": ["…"]}]) by block id. */
export function problemsFromApi(
  blocks: readonly Block[],
  fieldErrors: Readonly<Record<string, readonly string[]>>,
): BlockProblems {
  const found: BlockProblems = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    const match = /^blocks\.(\d+)\.(\w+)$/.exec(key);
    const block = match ? blocks[Number(match[1])] : undefined;
    if (block && match?.[2] && messages[0]) {
      found[block.id] = { ...found[block.id], [match[2]]: messages[0] };
    }
  }
  return found;
}

export function hasContent(blocks: readonly Block[]): boolean {
  return blocks.some((block) => block.type !== "divider");
}

export function imageProblem(file: { size: number; type: string; name: string }): string | null {
  const name = file.name.toLowerCase();
  const fits = ["image/jpeg", "image/png"].includes(file.type) || /\.(jpe?g|png)$/.test(name);
  if (!fits) return "Choose a JPEG or PNG picture.";
  if (file.size > IMAGE_MAX_BYTES) return "Pictures can be up to 5 MB.";
  return null;
}

/** "a@x.com, b@y.com" or one per line → the addresses, and the first one that isn't. */
export function parseAddresses(value: string): { addresses: string[]; problem: string | null } {
  const parts = value
    .split(/[\s,;]+/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  const addresses = [...new Set(parts)];
  if (addresses.length === 0) return { addresses, problem: "Add an email address." };
  const wrong = addresses.find((address) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address));
  if (wrong) return { addresses, problem: `“${wrong}” isn’t an email address.` };
  if (addresses.length > MAX_TEST_ADDRESSES)
    return { addresses, problem: `Send tests to up to ${MAX_TEST_ADDRESSES} addresses.` };
  return { addresses, problem: null };
}

// --- reports ------------------------------------------------------------------------------------

export interface NewsletterStats {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  complained: number;
  failed: number;
  skipped: number;
  waiting: number;
  unsubscribed: number;
  open_rate: number | null;
  click_rate: number | null;
}

export function percent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return "—";
  const value = rate * 100;
  return `${value >= 10 || value === 0 ? Math.round(value) : value.toFixed(1)}%`;
}

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  sending: "Sending",
  sent: "Sent",
};

export const STATUS_TONES: Record<string, "neutral" | "info" | "warning" | "success"> = {
  draft: "neutral",
  scheduled: "info",
  sending: "warning",
  sent: "success",
};

/** The recipients filter on a report, in the API's words. */
export const RECIPIENT_FILTERS = [
  { value: "", label: "Everyone" },
  { value: "opened", label: "Opened" },
  { value: "clicked", label: "Clicked" },
  { value: "bounced", label: "Bounced" },
  { value: "unsubscribed", label: "Unsubscribed" },
  { value: "failed", label: "Failed" },
  { value: "skipped", label: "Not sent" },
] as const;

/** "Delivered to 412 of 420 · 3 bounced" under the figures. */
export function deliveryLine(stats: NewsletterStats): string {
  const parts = [
    `Delivered to ${stats.delivered.toLocaleString("en-GB")} of ${stats.sent.toLocaleString("en-GB")}`,
  ];
  if (stats.bounced) parts.push(`${stats.bounced} bounced`);
  if (stats.failed) parts.push(`${stats.failed} failed`);
  if (stats.skipped) parts.push(`${stats.skipped} not sent (unsubscribed)`);
  if (stats.waiting) parts.push(`${stats.waiting} waiting`);
  return parts.join(" · ");
}

/** A local date and time ("2026-12-10", "08:30") → an ISO instant, or null if unusable. */
export function scheduleInstant(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const when = new Date(`${date}T${time}:00`);
  return Number.isNaN(when.getTime()) ? null : when.toISOString();
}

export function scheduleProblem(instant: string | null, now: number): string | null {
  if (instant === null) return "Choose a date and time.";
  const at = new Date(instant).getTime();
  if (at < now + 2 * 60_000) return "Choose a time at least a few minutes from now.";
  if (at > now + MAX_SCHEDULE_DAYS * 86_400_000)
    return `Schedule up to ${MAX_SCHEDULE_DAYS} days ahead.`;
  return null;
}
