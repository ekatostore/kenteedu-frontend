import { describe, expect, it } from "vitest";

import {
  checkPassword,
  cleanCode,
  codeProblem,
  confirmProblem,
  countdownText,
  passwordProblem,
  strength,
} from "./password-rules";

describe("password rules", () => {
  it("checks the three rules the form can see", () => {
    expect(checkPassword("Accra2026").map((rule) => rule.met)).toEqual([false, true, false]);
    expect(checkPassword("Accra#2026!").every((rule) => rule.met)).toBe(true);
  });

  it("scores strength like the API", () => {
    expect(strength("")).toBe(0);
    expect(strength("accra#2026")).toBe(3);
    expect(strength("Northbridge#2026")).toBe(4);
  });

  it("explains the first problem", () => {
    expect(passwordProblem("")).toBe("Choose a password.");
    expect(passwordProblem("short1!")).toBe("Use at least 10 characters.");
    expect(passwordProblem("longenough!")).toBe("Add a number.");
    expect(passwordProblem("longenough1")).toBe("Add a symbol, like ! or #.");
    expect(passwordProblem("longenough1!")).toBeNull();
    expect(confirmProblem("a", "")).toBe("Type the password again.");
    expect(confirmProblem("a", "b")).toBe("The passwords don’t match.");
  });
});

describe("codes", () => {
  it("accepts six digits with spaces", () => {
    expect(cleanCode(" 481 920 ")).toBe("481920");
    expect(codeProblem("481 920")).toBeNull();
    expect(codeProblem("4819")).toBe("Enter the 6-digit code.");
    expect(countdownText(42)).toBe("0:42");
    expect(countdownText(65.2)).toBe("1:06");
    expect(countdownText(-3)).toBe("0:00");
  });
});
