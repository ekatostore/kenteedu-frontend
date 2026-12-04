import { describe, expect, it } from "vitest";

import {
  addBlock,
  blockProblems,
  blocksFrom,
  deliveryLine,
  goodUrl,
  moveBlock,
  newBlock,
  parseAddresses,
  percent,
  problemsFromApi,
  removeBlock,
  scheduleProblem,
  type Block,
} from "./newsletter";

describe("blocks", () => {
  it("gives new blocks ids no other block has", () => {
    const blocks: Block[] = [
      { id: "b2", type: "text", text: "" },
      { id: "b1", type: "heading", text: "" },
    ];
    expect(newBlock("button", blocks)).toEqual({ id: "b3", type: "button", label: "", url: "" });
    expect(addBlock(blocks, "divider", 0)[0]).toEqual({ id: "b3", type: "divider" });
  });

  it("moves and removes", () => {
    const blocks: Block[] = [
      { id: "a", type: "divider" },
      { id: "b", type: "divider" },
      { id: "c", type: "divider" },
    ];
    expect(moveBlock(blocks, 0, 1).map((b) => b.id)).toEqual(["b", "a", "c"]);
    expect(moveBlock(blocks, 0, -1).map((b) => b.id)).toEqual(["a", "b", "c"]);
    expect(removeBlock(blocks, 1).map((b) => b.id)).toEqual(["a", "c"]);
  });

  it("reads what the API sent, dropping what it doesn't know", () => {
    expect(blocksFrom([{ id: "x", type: "text", text: "Hi" }, { type: "video" }, "junk"])).toEqual([
      { id: "x", type: "text", text: "Hi" },
    ]);
    expect(blocksFrom(null)).toEqual([]);
  });

  it("checks like the API", () => {
    const blocks: Block[] = [
      { id: "h", type: "heading", text: "" },
      { id: "btn", type: "button", label: "Go", url: "javascript:alert(1)" },
      { id: "img", type: "image", image: "", link: "" },
    ];
    expect(blockProblems(blocks, false)).toEqual({
      btn: { url: "Use a full web address (https://…) or mailto:." },
    });
    const sending = blockProblems(blocks, true);
    expect(Object.keys(sending)).toEqual(["h", "btn", "img"]);
    expect(goodUrl("https://northbridge.example.test/x")).toBe(true);
    expect(goodUrl("mailto:office@school.test")).toBe(true);
    expect(goodUrl("www.school.test")).toBe(false);
  });

  it("puts the API's errors on the right block", () => {
    const blocks: Block[] = [
      { id: "a", type: "text", text: "" },
      { id: "b", type: "text", text: "" },
    ];
    expect(problemsFromApi(blocks, { "blocks.1.text": ["Too long."], subject: ["Add."] })).toEqual({
      b: { text: "Too long." },
    });
  });
});

describe("sending", () => {
  it("reads test addresses", () => {
    expect(parseAddresses("A@x.test, b@y.test\nA@x.test")).toEqual({
      addresses: ["a@x.test", "b@y.test"],
      problem: null,
    });
    expect(parseAddresses("nope").problem).toBe("“nope” isn’t an email address.");
    expect(parseAddresses("").problem).toBe("Add an email address.");
  });

  it("checks the schedule", () => {
    const now = Date.parse("2026-12-03T10:00:00Z");
    expect(scheduleProblem(null, now)).toBe("Choose a date and time.");
    expect(scheduleProblem("2026-12-03T10:01:00Z", now)).toBe(
      "Choose a time at least a few minutes from now.",
    );
    expect(scheduleProblem("2026-12-04T08:00:00Z", now)).toBeNull();
    expect(scheduleProblem("2027-06-04T08:00:00Z", now)).toBe("Schedule up to 90 days ahead.");
  });

  it("writes the figures", () => {
    expect(percent(0.4234)).toBe("42%");
    expect(percent(0.034)).toBe("3.4%");
    expect(percent(null)).toBe("—");
    expect(
      deliveryLine({
        sent: 420,
        delivered: 412,
        opened: 0,
        clicked: 0,
        bounced: 3,
        complained: 0,
        failed: 0,
        skipped: 2,
        waiting: 0,
        unsubscribed: 0,
        open_rate: null,
        click_rate: null,
      }),
    ).toBe("Delivered to 412 of 420 · 3 bounced · 2 not sent (unsubscribed)");
  });
});
