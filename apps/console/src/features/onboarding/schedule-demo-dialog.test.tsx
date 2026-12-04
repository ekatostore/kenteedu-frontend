import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type * as Api from "./api";
import { ScheduleDemoDialog } from "./schedule-demo-dialog";

const mocks = vi.hoisted(() => ({ mutate: vi.fn() }));

vi.mock("@/features/auth/session", () => ({
  useSession: () => ({
    staff: { id: "me", full_name: "Selasi Amedzro" },
    can: () => true,
  }),
}));

vi.mock("./api", async (importOriginal) => ({
  ...(await importOriginal<typeof Api>()),
  useHosts: () => ({
    isPending: false,
    isError: false,
    data: {
      date: "2026-11-30",
      hosts: [
        {
          id: "efua",
          full_name: "Efua Mensah",
          role_label: "Support",
          booked: [{ starts_at: "2026-11-30T10:00:00Z", ends_at: "2026-11-30T10:30:00Z" }],
        },
        { id: "me", full_name: "Selasi Amedzro", role_label: "Platform Super Admin", booked: [] },
      ],
    },
  }),
  useScheduleDemo: () => ({ mutate: mocks.mutate, isPending: false }),
}));

const request = {
  id: "8f2c1d6e-3b4a-4c5d-9e8f-0a1b2c3d4e5f",
  reference: "REQ-2026-0148",
  school_name: "Accra Grace Academy",
  contact_name: "Kwabena Asiedu",
  contact_role_label: "Head teacher",
  contact_method: "phone",
  preferred_time: "morning",
  stage: "new",
  owner: { id: "efua", full_name: "Efua Mensah" },
} as unknown as Api.RequestDetail;

function renderDialog() {
  const onBooked = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <ScheduleDemoDialog request={request} open onOpenChange={onOpenChange} onBooked={onBooked} />,
  );
  return { onBooked, onOpenChange };
}

beforeEach(() => {
  mocks.mutate.mockReset();
  // Monday 30 November 2026, 09:10 in Ghana.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(Date.UTC(2026, 10, 30, 9, 10)));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ScheduleDemoDialog", () => {
  it("starts on today with the request's owner as host and their busy times crossed out", () => {
    renderDialog();
    expect(screen.getByRole("dialog", { name: "Schedule a demo" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Date/)).toHaveValue("2026-11-30");
    expect(screen.getByRole("combobox", { name: /^Host/ })).toHaveValue("efua");
    expect(screen.getByRole("radio", { name: "09:00 (already passed)" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "10:00 (the host is busy)" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "09:30" })).toBeEnabled();
  });

  it("asks for a time before booking", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.click(screen.getByRole("button", { name: "Book demo" }));
    expect(await screen.findByText("Choose a time.")).toBeInTheDocument();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("books the chosen slot and reports it", async () => {
    const user = userEvent.setup();
    mocks.mutate.mockImplementation((_input, options) =>
      options.onSuccess({ method_label: "Phone call" }),
    );
    const { onBooked, onOpenChange } = renderDialog();

    await user.click(screen.getByRole("radio", { name: "09:30" }));
    await user.click(screen.getByRole("button", { name: "Book demo" }));

    expect(mocks.mutate).toHaveBeenCalledWith(
      {
        method: "phone",
        date: "2026-11-30",
        start_time: "09:30",
        duration_minutes: 30,
        host: "efua",
        meeting_link: "",
        notify_school: true,
        move_to_demo_booked: true,
      },
      expect.anything(),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onBooked).toHaveBeenCalledWith(
      "Phone call booked for Mon 30 Nov at 09:30 with Efua Mensah. The school is being sent an SMS and email.",
    );
  });

  it("frees the busy times when another host is chosen", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.selectOptions(screen.getByRole("combobox", { name: /^Host/ }), "me");
    expect(screen.getByRole("radio", { name: "10:00" })).toBeEnabled();
  });
});
