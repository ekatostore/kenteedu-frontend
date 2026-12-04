// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";
import type * as EnvModule from "@/config/env";

import { emptyJoinRequest, joinRequestSchema } from "./schema";
import { confirmationLabel, submitJoinRequest } from "./submit";

// These tests cover the real API path, so switch the stand-ins off.
vi.mock("@/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof EnvModule>();
  return { ...actual, apiMocksEnabled: false };
});

const data = joinRequestSchema.parse({
  ...emptyJoinRequest,
  schoolName: "Accra Grace Academy",
  schoolType: "basic-jhs",
  region: "Greater Accra",
  city: "Madina",
  studentBand: "200-499",
  fullName: "Ama Owusu",
  role: "head",
  phone: "024 412 3456",
  email: "ama@accragrace.edu.gh",
  plan: "term",
  modules: ["fees"],
  consent: true,
});

function respondWith(body: unknown, status = 201) {
  const fetchMock = vi.fn((_url: URL, _init: RequestInit) =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("submitJoinRequest (API)", () => {
  it("posts the payload with the bot checks and returns the receipt", async () => {
    const fetchMock = respondWith({
      reference: "REQ-2026-0148",
      confirmation_channels: ["sms", "email"],
    });

    const receipt = await submitJoinRequest(data, { honeypot: "", elapsedMs: 42_000.4 });

    expect(receipt).toEqual({
      reference: "REQ-2026-0148",
      confirmationChannels: ["sms", "email"],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://localhost:8000/api/v1/onboarding/requests/");
    expect(init?.method).toBe("POST");
    const body = JSON.parse(String(init?.body)) as Record<string, Record<string, unknown>>;
    expect(body.school?.name).toBe("Accra Grace Academy");
    expect(body.contact?.phone).toBe("+233244123456");
    expect(body.needs?.optional_modules).toEqual(["fees"]);
    expect(body.meta).toEqual({ honeypot: "", elapsed_ms: 42_000 });
  });

  it("turns API validation errors into field errors", async () => {
    respondWith(
      {
        code: "validation_error",
        detail: "Please check the highlighted fields.",
        contact: { email: ["Enter an email address like name@school.edu.gh."] },
      },
      400,
    );

    const error = await submitJoinRequest(data, { honeypot: "", elapsedMs: 42_000 }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fieldErrors["contact.email"]).toEqual([
      "Enter an email address like name@school.edu.gh.",
    ]);
  });

  it("never calls the API for bots", async () => {
    const fetchMock = respondWith({ reference: "REQ-2026-0001" });
    await submitJoinRequest(data, { honeypot: "Acme Ltd", elapsedMs: 42_000 });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("confirmationLabel", () => {
  it("only promises the channels the API names", () => {
    expect(confirmationLabel(["sms", "email"])).toBe("Confirmation sent by SMS and email");
    expect(confirmationLabel(["sms"])).toBe("Confirmation sent by SMS");
    expect(confirmationLabel(["email"])).toBe("Confirmation sent by email");
    expect(confirmationLabel([])).toBeNull();
    expect(confirmationLabel(undefined)).toBeNull();
  });
});
