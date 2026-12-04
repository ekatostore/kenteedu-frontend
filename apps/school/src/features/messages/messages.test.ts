import { describe, expect, it } from "vitest";

import type { Message } from "./api";
import { toggleReaction } from "./api";
import {
  canEdit,
  canSend,
  duration,
  firstUnread,
  groupByDay,
  insertMention,
  keptMentions,
  memberIds,
  mentionQuery,
  mergeMessages,
  newBody,
  presenceText,
  quoteText,
  receiptLabel,
  segments,
  typingText,
  validateNew,
  type NewValues,
} from "./messages";

const message = (
  id: string,
  created_at = "2026-11-29T10:00:00Z",
  extra: Partial<Message> = {},
): Message => ({
  id,
  body: id,
  sender: null,
  mine: false,
  system: false,
  attachment: null,
  created_at,
  client_id: null,
  reply_to: null,
  forwarded: false,
  mentions: [],
  edited: false,
  deleted: false,
  reactions: [],
  link_preview: null,
  receipt: null,
  can_delete: false,
  ...extra,
});

const empty: NewValues = {
  kind: "group",
  name: "",
  people: {},
  groups: [],
  text: "",
  admins_only: false,
};

describe("messages", () => {
  it("joins older pages and the latest without repeats", () => {
    expect(
      mergeMessages([message("a"), message("b")], [message("b"), message("c")]).map((m) => m.id),
    ).toEqual(["a", "b", "c"]);
  });

  it("groups by day", () => {
    const groups = groupByDay(
      [message("a", "x"), message("b", "x"), message("c", "y")],
      (value) => value,
    );
    expect(groups.map((group) => group.items.length)).toEqual([2, 1]);
  });

  it("adds the quick groups to the people chosen", () => {
    const quick = [
      { key: "jhs2", people: ["p2", "p3"] },
      { key: "hods", people: ["p9"] },
    ];
    expect(memberIds({ people: { p1: "A", p2: "B" }, groups: ["jhs2"] }, quick)).toEqual([
      "p1",
      "p2",
      "p3",
    ]);
  });

  it("checks and sends a new conversation", () => {
    expect(validateNew(empty, [])).toEqual({
      name: "Give the group a name.",
      people: "Add at least one person.",
    });
    expect(validateNew({ ...empty, kind: "direct" }, ["p1"])).toEqual({ text: "Write a message." });
    expect(newBody({ ...empty, kind: "direct", text: " Hi " }, ["p1"])).toEqual({
      kind: "direct",
      to: "p1",
      text: "Hi",
      admins_only: false,
    });
    expect(newBody({ ...empty, name: " JHS 2 ", admins_only: true }, ["p1", "p2"])).toEqual({
      kind: "group",
      name: "JHS 2",
      members: ["p1", "p2"],
      text: "",
      admins_only: true,
    });
  });

  it("sends text or a file", () => {
    expect(canSend("  ", null)).toBe(false);
    expect(canSend("", "file")).toBe(true);
  });
});

describe("the chat (C1)", () => {
  it("shows a message on its way until the API has it", () => {
    const pending = message("pending:k1", "2026-11-29T10:05:00Z", { client_id: "k1", mine: true });
    const other = message("pending:k2", "2026-11-29T10:06:00Z", { client_id: "k2", mine: true });
    const sent = message("m9", "2026-11-29T10:05:01Z", { client_id: "k1", mine: true });
    expect(mergeMessages([], [message("a")], [pending, other]).map((m) => m.id)).toEqual([
      "a",
      "pending:k1",
      "pending:k2",
    ]);
    expect(mergeMessages([], [message("a"), sent], [pending, other]).map((m) => m.id)).toEqual([
      "a",
      "m9",
      "pending:k2",
    ]);
  });

  it("edits for 15 minutes, only your own", () => {
    const now = new Date("2026-11-29T10:14:00Z");
    expect(canEdit(message("a", "2026-11-29T10:00:00Z", { mine: true }), now)).toBe(true);
    expect(canEdit(message("a", "2026-11-29T09:58:00Z", { mine: true }), now)).toBe(false);
    expect(canEdit(message("a", "2026-11-29T10:00:00Z"), now)).toBe(false);
    expect(canEdit(message("a", "2026-11-29T10:00:00Z", { mine: true, deleted: true }), now)).toBe(
      false,
    );
  });

  it("puts the New messages line before the first unread from someone else", () => {
    const list = [
      message("a", "2026-11-29T09:00:00Z"),
      message("b", "2026-11-29T10:30:00Z", { mine: true }),
      message("c", "2026-11-29T10:31:00Z"),
    ];
    expect(firstUnread(list, "2026-11-29T10:00:00Z")).toBe(2);
    expect(firstUnread(list, "2026-11-29T11:00:00Z")).toBe(-1);
    expect(firstUnread(list, null)).toBe(0);
  });

  it("says what the ticks mean", () => {
    expect(receiptLabel({ state: "read", read: 1, of: 1 }, false)).toBe("Read");
    expect(receiptLabel({ state: "delivered", read: 0, of: 1 }, false)).toBe("Delivered");
    expect(receiptLabel({ state: "sent", read: 2, of: 5 }, true)).toBe("Read by 2 of 5");
    expect(receiptLabel({ state: "read", read: 5, of: 5 }, true)).toBe("Read by everyone");
    expect(receiptLabel(null, true)).toBe("");
  });

  it("says when someone was last here", () => {
    const at = (value: string) => value.slice(11, 16);
    const now = new Date("2026-11-29T15:00:00");
    expect(presenceText({ online: true, last_seen: null }, at, now)).toBe("Online");
    expect(presenceText({ online: false, last_seen: "2026-11-29T14:05:00" }, at, now)).toBe(
      "Last seen today at 14:05",
    );
    expect(presenceText({ online: false, last_seen: "2026-11-28T09:12:00" }, at, now)).toBe(
      "Last seen yesterday at 09:12",
    );
    expect(presenceText(null, at, now)).toBe("");
  });

  it("names who is typing", () => {
    expect(typingText(["Kojo Mensah"])).toBe("Kojo is typing…");
    expect(typingText(["Kojo Mensah", "Ama Owusu"])).toBe("Kojo and Ama are typing…");
    expect(typingText(["A", "B", "C"])).toBe("3 people are typing…");
    expect(typingText([])).toBe("");
  });

  it("finds the @mention being typed and fills it in", () => {
    expect(mentionQuery("Thanks @ko", 10)).toEqual({ start: 7, query: "ko" });
    expect(mentionQuery("email@school", 12)).toBeNull();
    const filled = insertMention("Thanks @ko please", 7, 10, "Kojo Mensah");
    expect(filled.text).toBe("Thanks @Kojo Mensah  please");
    expect(keptMentions("Hi @Kojo Mensah", { p1: "Kojo Mensah", p2: "Ama Owusu" })).toEqual(["p1"]);
  });

  it("finds links and mentions in a message", () => {
    expect(segments("See https://ges.gov.gh/news. @Ama Owusu", ["Ama Owusu"])).toEqual([
      { kind: "text", text: "See " },
      { kind: "link", text: "https://ges.gov.gh/news", href: "https://ges.gov.gh/news" },
      { kind: "text", text: ". " },
      { kind: "mention", text: "@Ama Owusu" },
    ]);
    expect(segments("javascript:alert(1)")).toEqual([
      { kind: "text", text: "javascript:alert(1)" },
    ]);
  });

  it("toggles your reaction like the API", () => {
    const start = [{ emoji: "👍", count: 2, mine: true, people: ["Kojo", "You"] }];
    expect(toggleReaction(start, "👍")).toEqual([
      { emoji: "👍", count: 1, mine: false, people: ["Kojo"] },
    ]);
    expect(toggleReaction(start, "❤️").map((r) => [r.emoji, r.count, r.mine])).toEqual([
      ["👍", 1, false],
      ["❤️", 1, true],
    ]);
  });

  it("describes voice notes, photos and deleted messages in quotes", () => {
    expect(quoteText("", "audio/webm", false)).toBe("🎤 Voice note");
    expect(quoteText("", "image/png", false)).toBe("📷 Photo");
    expect(quoteText("Hi", "", true)).toBe("This message was deleted");
    expect(duration(125)).toBe("2:05");
  });
});
