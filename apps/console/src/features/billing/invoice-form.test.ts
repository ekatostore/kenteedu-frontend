import { describe, expect, it } from "vitest";

import type { AddOn } from "./api";
import { invoiceLinesTotal, validateInvoice, type InvoiceDraft } from "./invoice-form";

const school = { id: "8f2c1d6e-3b4a-4c5d-9e8f-0a1b2c3d4e5f", name: "Kumasi Royal Basic" };

const draft: InvoiceDraft = {
  school,
  kind: "next_period",
  students: "",
  lines: [{ description: "", quantity: "1", unit_price: "" }],
  addons: [],
  due_on: "",
  send: true,
};

const sms: AddOn = {
  id: "a1",
  name: "Extra SMS bundle · 5,000",
  price: "250.00",
  price_is_minimum: false,
  price_display: "GH₵ 250",
  charge: "once",
  charge_label: "One-off purchase",
  applies_to: "all",
  applies_to_label: "Both plans",
  sms_credits: 5000,
  is_active: true,
};

describe("validateInvoice", () => {
  it("sends a next-period invoice, counting students on the day unless given", () => {
    expect(validateInvoice(draft).input).toEqual({
      school: school.id,
      kind: "next_period",
      items: [],
      addons: [],
      send: true,
    });
    expect(validateInvoice({ ...draft, students: "384" }).input?.students).toBe(384);
    expect(validateInvoice({ ...draft, students: "lots" }).errors.students).toBeDefined();
  });

  it("needs a school", () => {
    expect(validateInvoice({ ...draft, school: null }).errors.school).toBe("Choose the school.");
  });

  it("checks custom lines and the due date", () => {
    const custom: InvoiceDraft = {
      ...draft,
      kind: "custom",
      lines: [
        { description: "Data migration", quantity: "1", unit_price: "1,500" },
        { description: "", quantity: "1", unit_price: "" },
      ],
      addons: [{ addon: "a1", quantity: "2" }],
      due_on: "2026-12-15",
    };
    expect(validateInvoice(custom).input).toEqual({
      school: school.id,
      kind: "custom",
      items: [{ description: "Data migration", quantity: 1, unit_price: "1500.00" }],
      addons: [{ addon: "a1", quantity: 2 }],
      due_on: "2026-12-15",
      send: true,
    });
    expect(invoiceLinesTotal(custom, [sms])).toBe(2000);

    const broken = validateInvoice({
      ...custom,
      lines: [{ description: "", quantity: "0", unit_price: "x" }],
      due_on: "",
    });
    expect(broken.input).toBeNull();
    expect(Object.keys(broken.errors).sort()).toEqual([
      "due_on",
      "lines.0.description",
      "lines.0.quantity",
      "lines.0.unit_price",
    ]);
  });

  it("asks for something to charge", () => {
    expect(
      validateInvoice({ ...draft, kind: "custom", due_on: "2026-12-15" }).errors[
        "lines.0.description"
      ],
    ).toBe("Add at least one line or add-on.");
  });
});
