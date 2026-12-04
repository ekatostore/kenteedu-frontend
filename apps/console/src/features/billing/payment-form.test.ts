import { describe, expect, it } from "vitest";

import { paymentInput, validatePayment, type PaymentValues } from "./payment-form";

const values: PaymentValues = {
  amount: "9,600.00",
  received_on: "2026-11-25",
  method: "bank",
  network: "",
  reference: "GCB-TRF-88120917",
  note: "",
  proof: null,
  restore_access: true,
  email_receipt: true,
};

describe("validatePayment", () => {
  it("passes a full bank transfer", () => {
    expect(validatePayment(values, "2026-11-29", "9600.00")).toEqual({});
  });

  it("refuses more than the balance, future dates and missing references", () => {
    const errors = validatePayment(
      { ...values, amount: "10000", received_on: "2026-12-01", reference: " " },
      "2026-11-29",
      "9600.00",
    );
    expect(errors.amount).toMatch(/balance is GH₵ 9,600/);
    expect(errors.received_on).toBe("The date can’t be in the future.");
    expect(errors.reference).toBe("Enter the payment reference.");
  });

  it("needs the network for Mobile Money, and no reference for cash", () => {
    expect(validatePayment({ ...values, method: "momo" }, "2026-11-29", "9600.00").network).toBe(
      "Choose the network.",
    );
    expect(
      validatePayment({ ...values, method: "cash", reference: "" }, "2026-11-29", "9600.00"),
    ).toEqual({});
  });

  it("checks the proof's size and type", () => {
    const big = new File([new Uint8Array(6 * 1024 * 1024)], "slip.pdf", {
      type: "application/pdf",
    });
    const word = new File(["x"], "slip.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    expect(validatePayment({ ...values, proof: big }, "2026-11-29", "9600.00").proof).toMatch(
      /5 MB/,
    );
    expect(validatePayment({ ...values, proof: word }, "2026-11-29", "9600.00").proof).toMatch(
      /PDF, PNG or JPEG/,
    );
  });
});

describe("paymentInput", () => {
  it("sends a plain amount, and no network unless it's Mobile Money", () => {
    const input = paymentInput({ ...values, network: "mtn" });
    expect(input.amount).toBe("9600.00");
    expect(input.network).toBe("");
    expect(paymentInput({ ...values, method: "momo", network: "mtn" }).network).toBe("mtn");
  });
});
