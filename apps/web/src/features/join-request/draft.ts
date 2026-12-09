import { emptyJoinRequest, type JoinRequestInput } from "./schema";

const DRAFT_KEY = "join-request-draft:v1";

const EXCLUDED: ReadonlySet<keyof JoinRequestInput> = new Set(["consent"]);

type Draft = Partial<JoinRequestInput>;

function sanitize(raw: unknown): Draft {
  if (typeof raw !== "object" || raw === null) return {};
  const source = raw as Record<string, unknown>;
  const draft: Record<string, unknown> = {};

  for (const [key, emptyValue] of Object.entries(emptyJoinRequest)) {
    if (EXCLUDED.has(key as keyof JoinRequestInput)) continue;
    const value = source[key];
    if (Array.isArray(emptyValue)) {
      if (Array.isArray(value) && value.every((item) => typeof item === "string"))
        draft[key] = value;
    } else if (typeof value === typeof emptyValue) {
      draft[key] = value;
    }
  }

  return draft as Draft;
}

export function loadDraft(): Draft | null {
  try {
    const stored = window.sessionStorage.getItem(DRAFT_KEY);
    if (!stored) return null;
    const draft = sanitize(JSON.parse(stored));
    return Object.keys(draft).length > 0 ? draft : null;
  } catch {
    return null;
  }
}

export function saveDraft(values: Draft): void {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(sanitize(values)));
  } catch {}
}

export function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
}
