type Tone = "accent" | "info" | "success" | "danger" | "neutral" | "warning" | "brand";

/** Invoice status badges (02/08, 02/14): overdue in all its forms is red. */
export function invoiceTone(status: string): Tone {
  if (status.startsWith("overdue")) return "danger";
  switch (status) {
    case "paid":
      return "success";
    case "sent":
      return "info";
    case "part_paid":
      return "warning";
    default:
      return "neutral";
  }
}

export function renewalTone(status: string): Tone {
  switch (status) {
    case "paid":
      return "success";
    case "invoice_sent":
      return "info";
    case "due_soon":
      return "warning";
    case "overdue":
      return "danger";
    default:
      return "neutral";
  }
}

export function subscriptionTone(status: string, held: string): Tone {
  if (held) return "danger";
  switch (status) {
    case "active":
      return "success";
    case "trial":
      return "info";
    case "read_only":
      return "danger";
    default:
      return "neutral";
  }
}

export const METHODS = [
  { code: "momo", label: "Mobile Money" },
  { code: "bank", label: "Bank transfer" },
  { code: "card", label: "Card" },
  { code: "cash", label: "Cash" },
  { code: "cheque", label: "Cheque" },
] as const;

export const NETWORKS = [
  { code: "mtn", label: "MTN" },
  { code: "telecel", label: "Telecel" },
  { code: "airteltigo", label: "AirtelTigo" },
] as const;

/** Every method but cash needs a reference (the API's rule). */
export function needsReference(method: string): boolean {
  return method !== "cash";
}

export const SUBSCRIPTION_STATUSES = [
  { code: "", label: "All" },
  { code: "trial", label: "Trial" },
  { code: "active", label: "Active" },
  { code: "read_only", label: "Read-only" },
  { code: "cancelled", label: "Cancelled" },
] as const;

export const DISCOUNTS = [
  { code: "none", label: "None" },
  { code: "early_adopter", label: "Early adopter (10%)" },
  { code: "sister_school", label: "Sister school (15%)" },
] as const;
