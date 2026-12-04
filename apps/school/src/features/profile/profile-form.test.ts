import { describe, expect, it } from "vitest";

import {
  changedText,
  contactChanged,
  profileChanges,
  profileForm,
  validateProfile,
} from "./profile-form";

const account = {
  full_name: "Ama Owusu",
  display_title: "Madam Owusu",
  email: "a.owusu@northbridge.edu.gh",
  phone: "+233243301020",
  phone_display: "024 330 1020",
};

describe("profile form", () => {
  it("starts from the account and sends nothing when nothing changed", () => {
    const form = profileForm(account);
    expect(form.phone).toBe("024 330 1020");
    expect(contactChanged(form, account)).toBe(false);
    expect(profileChanges(form, account)).toEqual({});
    expect(validateProfile(form, account)).toEqual({});
  });

  it("treats the same number written differently as unchanged", () => {
    const form = { ...profileForm(account), phone: "+233 24 330 1020" };
    expect(contactChanged(form, account)).toBe(false);
  });

  it("asks for the current password when the email or phone changes", () => {
    const form = { ...profileForm(account), email: "Ama@Northbridge.edu.gh" };
    expect(validateProfile(form, account).current_password).toMatch(/current password/);
    expect(profileChanges({ ...form, current_password: "secret" }, account)).toEqual({
      email: "ama@northbridge.edu.gh",
      current_password: "secret",
    });
  });

  it("keeps a way to reach the person", () => {
    const form = { ...profileForm(account), email: "", phone: "", current_password: "x" };
    expect(validateProfile(form, account).email).toBe("Keep an email address or a phone number.");
    expect(validateProfile({ ...profileForm(account), phone: "12" }, account).phone).toMatch(
      /Ghana/,
    );
  });

  it("sends a name change alone", () => {
    expect(
      profileChanges({ ...profileForm(account), display_title: " Mrs Owusu " }, account),
    ).toEqual({ display_title: "Mrs Owusu" });
  });
});

describe("changedText", () => {
  it("says how long ago the password changed", () => {
    const now = new Date("2026-11-29T12:00:00Z");
    expect(changedText(null, now)).toMatch(/haven’t changed/);
    expect(changedText("2026-11-29T08:00:00Z", now)).toBe("Last changed today.");
    expect(changedText("2026-11-28T08:00:00Z", now)).toBe("Last changed 1 day ago.");
    expect(changedText("2026-08-20T12:00:00Z", now)).toBe("Last changed 3 months ago.");
    expect(changedText("2024-11-01T12:00:00Z", now)).toBe("Last changed 2 years ago.");
  });
});
