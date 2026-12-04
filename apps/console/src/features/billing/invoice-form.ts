import type { AddOn, CreateInvoiceInput } from "./api";

export interface InvoiceDraft {
  school: { id: string; name: string } | null;
  kind: "next_period" | "custom";
  students: string;
  lines: { description: string; quantity: string; unit_price: string }[];
  addons: { addon: string; quantity: string }[];
  due_on: string;
  send: boolean;
}

function amount(value: string): number {
  const cleaned = value.replace(/[,\s]/g, "");
  return cleaned === "" ? Number.NaN : Number(cleaned);
}

/** The custom lines that have something typed in them (an empty last row is ignored). */
function filledLines(draft: InvoiceDraft) {
  return draft.lines.filter((line) => line.description.trim() || line.unit_price.trim());
}

/**
 * Checks "Create invoice" (02/08) before sending. Returns the errors, keyed like the form
 * ("lines.1.unit_price"), and the body to send when there are none.
 */
export function validateInvoice(draft: InvoiceDraft): {
  errors: Record<string, string>;
  input: CreateInvoiceInput | null;
} {
  const errors: Record<string, string> = {};
  if (!draft.school) errors.school = "Choose the school.";

  let students: number | undefined;
  if (draft.kind === "next_period" && draft.students.trim()) {
    students = amount(draft.students);
    if (!Number.isInteger(students) || students < 0) {
      errors.students = "Enter a whole number of students, or leave it empty.";
    }
  }

  const lines = draft.kind === "custom" ? filledLines(draft) : [];
  const items: CreateInvoiceInput["items"] = [];
  draft.lines.forEach((line, index) => {
    if (!lines.includes(line)) return;
    const quantity = amount(line.quantity);
    const price = amount(line.unit_price);
    if (!line.description.trim()) errors[`lines.${index}.description`] = "Describe the charge.";
    if (!Number.isInteger(quantity) || quantity < 1)
      errors[`lines.${index}.quantity`] = "1 or more.";
    if (!Number.isFinite(price) || price < 0)
      errors[`lines.${index}.unit_price`] = "Enter a price.";
    items.push({ description: line.description.trim(), quantity, unit_price: price.toFixed(2) });
  });

  const addons: CreateInvoiceInput["addons"] = [];
  if (draft.kind === "custom") {
    for (const row of draft.addons) {
      const quantity = amount(row.quantity);
      if (!Number.isInteger(quantity) || quantity < 1)
        errors.addons = "Add-on quantities must be 1 or more.";
      addons.push({ addon: row.addon, quantity });
    }
    if (items.length === 0 && addons.length === 0) {
      errors["lines.0.description"] = "Add at least one line or add-on.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.due_on)) errors.due_on = "Choose the due date.";
  }

  if (Object.keys(errors).length > 0 || !draft.school) return { errors, input: null };
  return {
    errors,
    input: {
      school: draft.school.id,
      kind: draft.kind,
      items,
      addons,
      ...(students !== undefined ? { students } : {}),
      ...(draft.kind === "custom" ? { due_on: draft.due_on } : {}),
      send: draft.send,
    },
  };
}

/** The custom invoice's total before tax and credit, or null while something isn't a number. */
export function invoiceLinesTotal(draft: InvoiceDraft, addons: readonly AddOn[]): number | null {
  if (draft.kind !== "custom") return null;
  let total = 0;
  for (const line of filledLines(draft)) {
    const value = amount(line.quantity) * amount(line.unit_price);
    if (!Number.isFinite(value)) return null;
    total += value;
  }
  for (const row of draft.addons) {
    const addon = addons.find((a) => a.id === row.addon);
    const value = amount(row.quantity) * Number(addon?.price ?? Number.NaN);
    if (!Number.isFinite(value)) return null;
    total += value;
  }
  return Math.round(total * 100) / 100;
}
