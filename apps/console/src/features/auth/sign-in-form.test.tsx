import { ApiError } from "@repo/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { signIn } from "./api";
import { SignInForm } from "./sign-in-form";

const navigation = vi.hoisted(() => ({
  replace: vi.fn(),
  params: new URLSearchParams("next=/billing/invoices"),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  useSearchParams: () => navigation.params,
}));

vi.mock("./api", () => ({ signIn: vi.fn() }));

const staff = {
  id: "1",
  full_name: "Selasi Amedzro",
  email: "selasi@kenteedu.com",
  role: "super_admin",
  role_label: "Platform Super Admin",
  permissions: ["overview.view"],
  two_step_enabled: true,
  last_seen_at: null,
};

function renderForm() {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <SignInForm />
    </QueryClientProvider>,
  );
  return client;
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/work email/i), "selasi@kenteedu.com");
  await user.type(screen.getByLabelText(/^password/i), "correct horse battery");
  await user.type(screen.getByLabelText(/authenticator code/i), "123 456");
}

beforeEach(() => {
  navigation.replace.mockReset();
  navigation.params = new URLSearchParams("next=/billing/invoices");
});

describe("SignInForm", () => {
  it("explains what's missing before sending anything", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter your work email.")).toBeInTheDocument();
    expect(
      screen.getByText("Enter the 6-digit code from your authenticator app."),
    ).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("signs in and goes back where the person was", async () => {
    vi.mocked(signIn).mockResolvedValue(staff);
    const user = userEvent.setup();
    const client = renderForm();
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(signIn).toHaveBeenCalledWith({
      email: "selasi@kenteedu.com",
      password: "correct horse battery",
      code: "123456",
    });
    expect(navigation.replace).toHaveBeenCalledWith("/billing/invoices");
    expect(client.getQueryData(["console", "me"])).toEqual(staff);
  });

  it("shows the API's answer and clears the secrets when the details are wrong", async () => {
    vi.mocked(signIn).mockRejectedValue(
      new ApiError({
        status: 400,
        code: "invalid_credentials",
        message: "That email, password or code isn’t right.",
      }),
    );
    const user = userEvent.setup();
    renderForm();
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That email, password or code isn’t right.",
    );
    expect(screen.getByLabelText(/^password/i)).toHaveValue("");
    expect(screen.getByLabelText(/work email/i)).toHaveValue("selasi@kenteedu.com");
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it("says when a session has ended", () => {
    navigation.params = new URLSearchParams("ended=1");
    renderForm();
    expect(screen.getByRole("status")).toHaveTextContent("Your session has ended.");
  });
});
