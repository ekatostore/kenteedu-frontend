import { describe, expect, it } from "vitest";

import {
  addTyping,
  backoff,
  clearTyping,
  parseEvent,
  pruneTyping,
  queriesFor,
  typingNames,
} from "./live";

describe("live updates", () => {
  it("backs off up to 30 seconds", () => {
    expect([0, 1, 2, 10].map(backoff)).toEqual([1000, 2000, 4000, 30_000]);
  });

  it("refreshes the conversation, the list and the bell for a message", () => {
    const event = parseEvent('{"kind":"message","conversation":"c1"}');
    expect(event).toEqual({ kind: "message", conversation: "c1" });
    expect(queriesFor(event!)).toEqual([
      ["school", "messages", "thread", "c1"],
      ["school", "messages", "list"],
      ["school", "notifications"],
    ]);
    expect(parseEvent("not json")).toBeNull();
  });
});

describe("typing", () => {
  it("shows who is typing for a few seconds, and clears when a message comes", () => {
    let state = addTyping({}, "c1", { id: "p1", name: "Kojo Mensah" }, 1_000);
    state = addTyping(state, "c1", { id: "p2", name: "Ama Owusu" }, 2_000);
    expect(typingNames(state, "c1", 3_000)).toEqual(["Kojo Mensah", "Ama Owusu"]);
    expect(typingNames(state, "c1", 7_500)).toEqual(["Ama Owusu"]);
    expect(typingNames(clearTyping(state, "c1"), "c1", 3_000)).toEqual([]);
    expect(typingNames(state, "other", 3_000)).toEqual([]);
    expect(typingNames(pruneTyping(state, 7_500), "c1")).toEqual(["Ama Owusu"]);
    expect(pruneTyping(state, 9_000)).toEqual({});
  });

  it("refreshes only the conversation for ticks", () => {
    expect(queriesFor({ kind: "receipt", conversation: "c1" })).toEqual([
      ["school", "messages", "thread", "c1"],
    ]);
    expect(
      queriesFor({ kind: "typing", conversation: "c1", person: { id: "p", name: "K" } }),
    ).toEqual([]);
  });
});
