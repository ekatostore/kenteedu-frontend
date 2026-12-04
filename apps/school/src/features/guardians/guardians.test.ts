import { describe, expect, it } from "vitest";

import {
  addGuardianInput,
  emptyGuardianValues,
  guardianChanges,
  guardianFiltersFrom,
  guardianSearch,
  inviteMessage,
  validateGuardian,
} from "./guardian-form";

const adjoa = { ...emptyGuardianValues(), full_name: "Adjoa  Owusu", phone: "0247781024" };

describe("guardians", () => {
  it("keeps the filters in the address", () => {
    const filters = guardianFiltersFrom(new URLSearchParams("q=owusu&portal=none&page=2"));
    expect(filters).toEqual({ q: "owusu", portal: "none", page: 2 });
    expect(guardianSearch(filters)).toBe("?q=owusu&portal=none&page=2");
    expect(guardianFiltersFrom(new URLSearchParams("portal=other")).portal).toBe("");
  });

  it("checks the name, phone and email", () => {
    expect(validateGuardian(adjoa)).toEqual({});
    expect(Object.keys(validateGuardian({ ...adjoa, phone: "", email: "x@" })).sort()).toEqual([
      "email",
      "phone",
    ]);
  });

  it("builds the request bodies", () => {
    expect(
      addGuardianInput(
        adjoa,
        ["s1", "s2"],
        { relationship: "Mother", is_primary: true, can_pick_up: true, receives_invoices: true },
        true,
      ),
    ).toEqual({
      new: {
        full_name: "Adjoa Owusu",
        phone: "0247781024",
        email: "",
        occupation: "",
        address: "",
      },
      students: ["s1", "s2"],
      relationship: "Mother",
      is_primary: true,
      can_pick_up: true,
      receives_invoices: true,
      invite_to_portal: true,
    });
    const unticked = addGuardianInput(
      adjoa,
      ["s1"],
      { relationship: "Father", is_primary: false, can_pick_up: false, receives_invoices: true },
      false,
    );
    expect("is_primary" in unticked).toBe(false);
    expect(guardianChanges({ ...adjoa, occupation: "Nurse" }, adjoa)).toEqual({
      occupation: "Nurse",
    });
  });

  it("says who couldn’t be invited", () => {
    const names = new Map([
      ["g1", "Adjoa Owusu"],
      ["g2", "Kofi Mensah"],
    ]);
    expect(
      inviteMessage(
        {
          invited: 2,
          results: [
            { id: "g1", ok: true },
            { id: "g2", ok: true },
          ],
        },
        names,
      ),
    ).toEqual({
      tone: "success",
      text: "Invited 2 guardians.",
    });
    expect(
      inviteMessage(
        {
          invited: 1,
          results: [
            { id: "g1", ok: true },
            { id: "g2", ok: false, error: "No phone number." },
          ],
        },
        names,
      ),
    ).toEqual({ tone: "warning", text: "Invited 1 guardian. Kofi Mensah: No phone number." });
  });
});
