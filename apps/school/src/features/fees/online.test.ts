import { describe, expect, it } from "vitest";

import { amountProblem, amountToSend, checkoutText, chosenAmount, defaultChoice } from "./online";

const options = {
  balance: "1450.00",
  minimum: "1.00",
  allow_part: true,
  choices: [
    { key: "early", amount: "1377.50" },
    { key: "balance", amount: "1450.00" },
  ],
};

describe("paying online", () => {
  it("picks the amount from a choice or what was typed", () => {
    expect(defaultChoice(options)).toBe("early");
    expect(defaultChoice({ ...options, choices: [] })).toBe("other");
    expect(chosenAmount(options, "balance", "")).toBe("1450.00");
    expect(chosenAmount(options, "other", " 250 ")).toBe("250");
    expect(amountToSend("250")).toBe("250.00");
    expect(amountToSend("1,250.5")).toBe("1250.50");
  });

  it("checks the amount like the API", () => {
    expect(amountProblem(options, "250")).toBe(null);
    expect(amountProblem(options, "1377.50")).toBe(null); // the early price
    expect(amountProblem(options, "abc")).toBe("Enter an amount in cedis, such as 250.00.");
    expect(amountProblem(options, "0")).toBe("Enter an amount in cedis, such as 250.00.");
    expect(amountProblem(options, "2000")).toBe("That’s more than the balance (GH₵ 1450.00).");
    expect(amountProblem(options, "0.50")).toBe("Pay at least GH₵ 1.00.");
    const whole = {
      ...options,
      allow_part: false,
      choices: [{ key: "balance", amount: "1450.00" }],
    };
    expect(amountProblem(whole, "1450")).toBe(null);
    expect(amountProblem(whole, "500")).toBe(
      "This invoice needs the full balance (GH₵ 1450.00) in one payment.",
    );
  });

  it("says how a checkout went", () => {
    expect(checkoutText("paid", "RC-2026-0042").body).toContain("RC-2026-0042");
    expect(checkoutText("pending", null).tone).toBe("info");
    expect(checkoutText("attention", null, "That's more than the balance").title).toBe(
      "Paid, but the school needs to look at it",
    );
    expect(checkoutText("failed", null, "Declined").body).toBe(
      "Declined. Nothing was taken. You can try again.",
    );
    expect(checkoutText("abandoned", null).tone).toBe("danger");
  });
});
