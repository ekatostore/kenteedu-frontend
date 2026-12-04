import { describe, expect, it } from "vitest";

import {
  parseStudents,
  payLabel,
  paymentProblems,
  planEstimate,
  primaryAction,
  startingMethod,
  startingPlan,
  studentsProblem,
  verificationText,
} from "./renew-form";

const plans = [{ code: "term" }, { code: "yearly" }];

describe("renew or change plan", () => {
  it("starts on the plan asked for, else the one the school renews on", () => {
    expect(startingPlan("yearly", plans, "term")).toBe("yearly");
    expect(startingPlan("gold", plans, "term")).toBe("term");
    expect(startingPlan(null, plans, "missing")).toBe("term");
  });

  it("uses the saved payment method only when it can be used", () => {
    expect(startingMethod("card", true)).toBe("card");
    expect(startingMethod("", true)).toBe("momo");
    expect(startingMethod("momo", false)).toBe("bank");
  });

  it("checks the student count against today's active students", () => {
    expect(parseStudents("1,248")).toBe(1248);
    expect(parseStudents("12a")).toBe(null);
    expect(studentsProblem("1,248", 1248)).toBe(null);
    expect(studentsProblem("1200", 1248)).toContain("at least");
    expect(studentsProblem("", 10)).toBe("Enter how many students to bill.");
    expect(studentsProblem("200000", 10)).toContain("more than");
  });

  it("needs a network and number for Mobile Money, and online payment for momo or card", () => {
    expect(
      paymentProblems({ method: "momo", network: "mtn", phone: "024 551 2093" }, true),
    ).toEqual({});
    expect(
      Object.keys(paymentProblems({ method: "momo", network: "", phone: "12" }, true)),
    ).toEqual(["network", "phone"]);
    expect(Object.keys(paymentProblems({ method: "card", network: "", phone: "" }, false))).toEqual(
      ["method"],
    );
    expect(paymentProblems({ method: "bank", network: "", phone: "" }, false)).toEqual({});
  });

  it("works out the card figures and button wording", () => {
    expect(planEstimate("25.00", 1248)).toBe(31200);
    expect(planEstimate("65", 1248)).toBe(81120);
    expect(payLabel("momo", 81120, "GH₵ 81,120")).toBe("Pay GH₵ 81,120");
    expect(payLabel("bank", 81120, "GH₵ 81,120")).toBe("Email me the invoice");
    expect(payLabel("card", 0, "GH₵ 0")).toBe("Confirm");
  });

  it("names the main action from the banner", () => {
    expect(primaryAction({ action: "renew" }, "term")).toBe("Renew now");
    expect(primaryAction({ action: "pay" }, "term")).toBe("Pay now");
    expect(primaryAction(null, "term")).toBe("Pay next term early");
    expect(primaryAction(null, "year")).toBe("Pay next year early");
  });

  it("says how a Paystack payment went", () => {
    expect(verificationText("paid", "KR-2026-0042").body).toContain("KR-2026-0042");
    expect(verificationText("pending", null).tone).toBe("info");
    expect(verificationText("failed", null).tone).toBe("danger");
  });
});
