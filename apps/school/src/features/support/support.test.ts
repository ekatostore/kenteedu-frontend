import { describe, expect, it } from "vitest";

import type { SupportSession } from "./api";
import { historyLine, minutesLeft, untilLine } from "./support";

const base: SupportSession = {
  id: "s1",
  staff_name: "Kwame Mensah",
  reason: "Fees question",
  status: "declined",
  status_label: "Declined",
  requested_at: "2026-12-03T10:00:00Z",
  request_expires_at: "",
  approved_at: "",
  approved_by: "",
  expires_at: "",
  started_at: "",
  ended_at: "",
  ended_by: "Ama Owusu",
  decline_note: "Not today",
};

describe("support access", () => {
  it("says what happened to a request", () => {
    expect(historyLine(base)).toBe("Declined by Ama Owusu: Not today");
    expect(historyLine({ ...base, status: "ended", decline_note: "" })).toBe("Ended by Ama Owusu");
    expect(historyLine({ ...base, status: "expired" })).toBe("Nobody answered in time");
    expect(historyLine({ ...base, status: "expired", started_at: "2026-12-03T10:05:00Z" })).toBe(
      "The hour ran out",
    );
  });

  it("counts the time left", () => {
    const now = Date.parse("2026-12-03T10:00:00Z");
    expect(minutesLeft("2026-12-03T10:30:10Z", now)).toBe(31);
    expect(minutesLeft("2026-12-03T09:00:00Z", now)).toBe(0);
    expect(minutesLeft(null, now)).toBe(0);
    expect(untilLine(null)).toBe("");
    expect(untilLine("2026-12-03T14:30:00Z")).toMatch(/^until \d{2}:\d{2}$/);
  });
});
