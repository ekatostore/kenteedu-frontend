import { describe, expect, it } from "vitest";

import {
  balanceAfter,
  blankItem,
  fromPesewas,
  paymentBody,
  paymentValuesFrom,
  requiredTotal,
  structureBody,
  structureValuesFrom,
  toPesewas,
  validatePayment,
  validateStructure,
  discountValuesFrom,
  validateDiscount,
  discountBody,
  splitPlan,
  planProblems,
} from "./fees";

const today = "2026-11-29";

describe("fees", () => {
  it("reads money without drifting", () => {
    expect(toPesewas("1,250.5")).toBe(125050);
    expect(toPesewas("12.345")).toBe(null);
    expect(toPesewas("abc")).toBe(null);
    expect(fromPesewas(145000)).toBe("1450.00");
    expect(balanceAfter("450.00", "200")).toBe("250.00");
  });

  it("adds up what every student pays", () => {
    const items = [
      { ...blankItem(), name: "Tuition", amount: "1250" },
      { ...blankItem(), name: "PTA", amount: "50", who_pays: "family" },
      { ...blankItem(), name: "Feeding", amount: "400", who_pays: "opted_in", required: false },
    ];
    expect(requiredTotal(items)).toBe(130000);
  });

  it("checks and sends a fee structure", () => {
    const values = { ...structureValuesFrom(null, "t1"), name: "JHS fees", levels: ["l1"] };
    const item = values.items[0];
    expect(item).toBeTruthy();
    const filled = {
      ...values,
      items: [
        { ...item!, name: "Tuition", amount: "1,250" },
        { ...blankItem(), name: "tuition ", amount: "x" },
      ],
    };
    const errors = validateStructure(filled);
    expect(Object.values(errors.rows ?? {})).toEqual([
      { name: "Each item needs its own name.", amount: "Enter an amount." },
    ]);
    const body = structureBody(
      {
        ...filled,
        items: [{ ...item!, name: " Bus ", amount: "350", who_pays: "transport", required: true }],
      },
      "active",
    );
    expect(body.items).toEqual([
      { name: "Bus", amount: "350.00", required: false, who_pays: "transport" },
    ]);
    expect(body.max_instalments).toBe(null);
    expect(body.late_fee).toBe(null);
  });

  it("checks a payment the way the API does", () => {
    const invoice = { balance: "450.00" };
    const values = paymentValuesFrom(invoice, today);
    expect(values.amount).toBe("450.00");
    expect(validatePayment({ ...values, reference: "MP1" }, invoice, today)).toEqual({});
    expect(validatePayment({ ...values, amount: "500", reference: "" }, invoice, today)).toEqual({
      amount: "That’s more than the balance (GH₵ 450.00).",
      reference: "Enter the transaction ID or reference.",
    });
    expect(
      validatePayment(
        { ...values, method: "cash", amount: "100", reference: "" },
        invoice,
        today,
        false,
      ).amount,
    ).toMatch(/full balance/);
    expect(
      validatePayment({ ...values, reference: "R", paid_on: "2026-12-01" }, invoice, today).paid_on,
    ).toMatch(/future/);
    expect(
      paymentBody({ ...values, method: "cash", network: "mtn", amount: "100" }, "inv").network,
    ).toBe("");
  });

  it("checks and sends a scholarship", () => {
    const values = {
      ...discountValuesFrom(null),
      name: "Academic scholarship",
      value: "100",
      applies_to: "tuition" as const,
    };
    expect(validateDiscount(values, [])).toEqual({});
    expect(validateDiscount({ ...values, value: "120" }, []).value).toBe(
      "Enter a percentage from 0 to 100.",
    );
    expect(validateDiscount({ ...values, rule: "early_payment" }, []).early_until).toMatch(
      /Choose the day/,
    );
    expect(
      validateDiscount({ ...values, from_term: "t2", until_term: "t1" }, ["t1", "t2"]).until_term,
    ).toMatch(/Until/);
    const body = discountBody({ ...values, students: [{ id: "s1", name: "Efua", detail: "" }] });
    expect(body.value).toBe("100.00");
    expect(body.students).toEqual(["s1"]);
    expect("students" in discountBody({ ...values, rule: "sibling" })).toBe(false);
  });

  it("splits a balance into a plan the API accepts", () => {
    const plan = splitPlan("1000.00", 3, "2026-11-30");
    expect(plan.map((step) => [step.due_on, step.amount])).toEqual([
      ["2026-11-30", "333.33"],
      ["2026-12-30", "333.33"],
      ["2027-01-30", "333.34"],
    ]);
    expect(planProblems(plan, "1000.00", 3, "2026-11-30")).toEqual([]);
    expect(planProblems(plan, "900.00", 2, "2026-12-01")).toEqual([
      "This fee structure allows up to 2 instalments.",
      "Instalments can’t be due in the past.",
      "The instalments must add up to the balance (GH₵ 900.00).",
    ]);
  });
});
