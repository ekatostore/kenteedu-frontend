// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import type * as EnvModule from "@/config/env";

import { contactSchema } from "./schema";
import { sendContactMessage } from "./submit";

vi.mock("@/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof EnvModule>();
  return { ...actual, apiMocksEnabled: false };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendContactMessage (API)", () => {
  it("posts the message with the bot checks and returns the reference", async () => {
    const fetchMock = vi.fn((_url: URL, _init: RequestInit) =>
      Promise.resolve(
        new Response(JSON.stringify({ reference: "MSG-2026-0412" }), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const data = contactSchema.parse({
      fullName: "Kofi Mensah",
      replyTo: "024 813 5520",
      schoolName: "",
      topic: "pricing",
      message: "How does the yearly plan work?",
    });

    const receipt = await sendContactMessage(data, { honeypot: "", elapsedMs: 9_000 });

    expect(receipt).toEqual({ reference: "MSG-2026-0412" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://localhost:8000/api/v1/contact/messages/");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      full_name: "Kofi Mensah",
      reply_channel: "phone",
      reply_to: "+233248135520",
      topic: "pricing",
      meta: { honeypot: "", elapsed_ms: 9_000 },
    });
  });
});
