import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

import { ContactForm } from "./contact-form";
import { sendContactMessage } from "./submit";
import type * as SubmitModule from "./submit";

vi.mock("./submit", async (importOriginal) => {
  const actual = await importOriginal<typeof SubmitModule>();
  return { ...actual, sendContactMessage: vi.fn() };
});

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const sendMock = vi.mocked(sendContactMessage);

async function fillForm(user: UserEvent) {
  await user.type(screen.getByRole("textbox", { name: "Your name" }), "Ama Owusu");
  await user.type(
    screen.getByRole("textbox", { name: "Phone number or email" }),
    "ama@example.com",
  );
  await user.selectOptions(screen.getByRole("combobox", { name: "What is it about?" }), "pricing");
  await user.type(
    screen.getByRole("textbox", { name: "Message" }),
    "How does billing work for two campuses?",
  );
}

beforeEach(() => {
  sendMock.mockReset();
  window.history.replaceState(null, "", "/contact");
});

describe("ContactForm", () => {
  it("shows a focused error summary when sent empty", async () => {
    const user = userEvent.setup();
    render(<ContactForm />);

    await user.click(screen.getByRole("button", { name: /Send message/ }));

    const heading = await screen.findByRole("heading", {
      name: "There’s a problem with your answers",
    });
    const summary = heading.closest("[data-slot=error-summary]") as HTMLElement;
    await waitFor(() => expect(summary).toHaveFocus());
    expect(within(summary).getAllByRole("link")).toHaveLength(4);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("sends the message and confirms where we will reply", async () => {
    sendMock.mockResolvedValue({ reference: "MSG-2026-0412" });
    const user = userEvent.setup();
    render(<ContactForm />);

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: /Send message/ }));

    const heading = await screen.findByRole("heading", { name: /Thanks, Ama/ });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByText("ama@example.com")).toBeVisible();
    expect(screen.getByText("MSG-2026-0412")).toBeVisible();
    expect(sendMock.mock.calls[0]?.[0]).toMatchObject({ topic: "pricing", fullName: "Ama Owusu" });
  });

  it("shows a server rejection on the field it belongs to", async () => {
    sendMock.mockRejectedValue(
      new ApiError({
        status: 400,
        code: "validation_error",
        message: "Some answers need attention.",
        fieldErrors: { reply_to: ["We couldn’t deliver to this address."] },
      }),
    );
    const user = userEvent.setup();
    render(<ContactForm />);

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: /Send message/ }));

    expect(
      await screen.findByRole("link", { name: "We couldn’t deliver to this address." }),
    ).toHaveAttribute("href", "#contact-replyTo");
  });

  it("points new schools to the Request to join form", async () => {
    const user = userEvent.setup();
    render(<ContactForm />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "What is it about?" }),
      "new-school",
    );
    expect(screen.getByRole("link", { name: "Request to join form" })).toHaveAttribute(
      "href",
      "/request-to-join",
    );
  });

  it("pre-selects the topic from ?topic=", async () => {
    window.history.replaceState(null, "", "/contact?topic=media");
    render(<ContactForm />);
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "What is it about?" })).toHaveValue("media"),
    );
  });
});
