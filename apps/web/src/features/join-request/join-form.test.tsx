import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

import { JoinForm } from "./join-form";
import { submitJoinRequest } from "./submit";
import type * as SubmitModule from "./submit";

vi.mock("./submit", async (importOriginal) => {
  const actual = await importOriginal<typeof SubmitModule>();
  return { ...actual, submitJoinRequest: vi.fn() };
});

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const submitMock = vi.mocked(submitJoinRequest);

function renderForm() {
  return render(<JoinForm aside={<p>Sidebar</p>} />);
}

/** Fill a text field in one go (typing every key made the long tests slow on some machines). */
async function enter(user: UserEvent, name: string, value: string) {
  await user.click(screen.getByRole("textbox", { name }));
  await user.paste(value);
}

async function fillRequiredFields(user: UserEvent) {
  await enter(user, "School name", "Accra Grace Academy");
  await user.selectOptions(screen.getByRole("combobox", { name: "School type" }), "basic-jhs");
  await user.selectOptions(screen.getByRole("combobox", { name: "Region" }), "Greater Accra");
  await enter(user, "City / town", "Madina");
  await user.selectOptions(screen.getByRole("combobox", { name: "Number of students" }), "500-999");
  await enter(user, "Full name", "Kwabena Asiedu");
  await user.selectOptions(screen.getByRole("combobox", { name: "Your role" }), "head");
  await enter(user, "Phone number", "024 813 5520");
  await enter(user, "Email", "k.asiedu@accragrace.edu.gh");
  await user.click(screen.getByRole("radio", { name: /Yearly plan/ }));
  await user.click(screen.getByRole("checkbox", { name: /may contact me about onboarding/ }));
}

beforeEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState({}, "", "/request-to-join");
  submitMock.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("JoinForm", () => {
  it("lists every problem in a focused error summary when sent empty", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: /Send request/ }));

    const summary = await screen.findByRole("heading", {
      name: "There’s a problem with your answers",
    });
    const summaryBox = summary.closest("[data-slot=error-summary]") as HTMLElement;
    await waitFor(() => expect(summaryBox).toHaveFocus());
    expect(
      within(summaryBox).getByRole("link", { name: "Enter your school’s name." }),
    ).toHaveAttribute("href", "#join-schoolName");
    expect(submitMock).not.toHaveBeenCalled();
  });

  it("moves to the field when an error in the summary is chosen", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: /Send request/ }));
    await user.click(await screen.findByRole("link", { name: "Enter your email address." }));

    await waitFor(() => expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus());
  });

  it("checks only the current step when moving to the next one", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("button", { name: /Next/ }));

    expect(await screen.findByText("Enter your school’s name.")).toBeInTheDocument();
    expect(screen.queryByText("Enter your full name.")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "School name" })).toHaveFocus();
  });

  it("pre-fills the plan and student range from a pricing link", async () => {
    window.history.replaceState({}, "", "/request-to-join?plan=term&students=650");
    renderForm();

    await waitFor(() => expect(screen.getByRole("radio", { name: /Term plan/ })).toBeChecked());
    expect(screen.getByRole("combobox", { name: "Number of students" })).toHaveValue("500-999");
  });

  it("sends a valid request and shows the confirmation", async () => {
    submitMock.mockResolvedValue({ reference: "REQ-2026-0148" });
    const user = userEvent.setup();
    renderForm();

    await fillRequiredFields(user);
    await user.click(screen.getByRole("button", { name: /Send request/ }));

    const heading = await screen.findByRole("heading", { name: "Thank you, Kwabena Asiedu!" });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByText("Reference REQ-2026-0148")).toBeInTheDocument();
    expect(
      screen.getByText(/will call you on 024 813 5520 within one working day/),
    ).toBeInTheDocument();

    const [data] = submitMock.mock.calls[0] ?? [];
    expect(data).toMatchObject({
      phone: "+233248135520",
      plan: "yearly",
      schoolName: "Accra Grace Academy",
    });
  });

  it("shows server field errors next to the right field", async () => {
    submitMock.mockRejectedValue(
      new ApiError({
        status: 400,
        code: "validation",
        message: "Please check the highlighted fields.",
        fieldErrors: { "contact.email": ["This email has already been used for another request."] },
      }),
    );
    const user = userEvent.setup();
    renderForm();

    await fillRequiredFields(user);
    await user.click(screen.getByRole("button", { name: /Send request/ }));

    const email = screen.getByRole("textbox", { name: "Email" });
    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    expect(email).toHaveAccessibleDescription(/already been used/);
  });

  it("keeps the answers and explains when sending fails", async () => {
    submitMock.mockRejectedValue(
      new ApiError({
        status: 503,
        code: "unavailable",
        message: "We couldn’t send your request just now.",
      }),
    );
    const user = userEvent.setup();
    renderForm();

    await fillRequiredFields(user);
    await user.click(screen.getByRole("button", { name: /Send request/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn’t send your request just now.",
    );
    expect(screen.getByRole("textbox", { name: "School name" })).toHaveValue("Accra Grace Academy");
  });

  it("restores a draft saved in this tab", async () => {
    window.sessionStorage.setItem(
      "join-request-draft:v1",
      JSON.stringify({ schoolName: "Tema Hills School", consent: true }),
    );
    renderForm();

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "School name" })).toHaveValue("Tema Hills School"),
    );
    // Consent is never restored from a draft.
    expect(
      screen.getByRole("checkbox", { name: /may contact me about onboarding/ }),
    ).not.toBeChecked();
  });
});
