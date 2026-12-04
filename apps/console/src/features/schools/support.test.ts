import { describe, expect, it } from "vitest";

import { canOpen, currentSession, reasonProblem, smsLine, smsShare, studentsLine } from "./support";
import type { SupportSession } from "./support-api";

const session: SupportSession = {
  id: "s1",
  staff_name: "Kwame Mensah",
  reason: "Fees question",
  status: "requested",
  status_label: "Waiting for the school",
  requested_at: "2026-12-03T10:00:00Z",
  request_expires_at: "2026-12-03T12:00:00Z",
  approved_at: "",
  approved_by: "",
  expires_at: "",
  started_at: "",
  ended_at: "",
  ended_by: "",
  decline_note: "",
  mine: true,
};

describe("support tools", () => {
  it("finds my open session and whether it can be opened", () => {
    expect(currentSession([{ ...session, mine: false }, session])?.id).toBe("s1");
    expect(currentSession([{ ...session, status: "ended" }])).toBeNull();
    expect(canOpen(session)).toBe(false);
    expect(canOpen({ ...session, status: "approved" })).toBe(true);
    expect(reasonProblem("hi")).toBe("Say why you need to look (the school sees it).");
    expect(reasonProblem("Term 2 invoices")).toBeNull();
  });

  it("writes the usage lines", () => {
    const sms = {
      used: 1240,
      allowance: 2000,
      left: 760,
      since: "2026-09-08",
      until: "2026-12-18",
    };
    expect(smsLine(sms)).toBe("1,240 of 2,000 used · 760 left");
    expect(smsShare(sms)).toBe(0.62);
    expect(smsLine(null)).toBe("No billing period yet");
    expect(studentsLine({ active: 420, billed: 400, estimated: 350, over_billed_by: 20 })).toBe(
      "420 on roll · 400 billed (20 more than billed)",
    );
    expect(studentsLine({ active: 20, billed: 0, estimated: 0, over_billed_by: 0 })).toBe(
      "20 on roll · none billed yet",
    );
  });
});
