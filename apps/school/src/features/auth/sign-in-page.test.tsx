import { ApiError } from "@repo/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { signIn, verifyTwoStep } from "./api";
import type { Account } from "./schemas";
import { SignInPage } from "./sign-in-page";

const navigation = vi.hoisted(() => ({
  replace: vi.fn(),
  params: new URLSearchParams("next=/students"),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace, push: vi.fn() }),
  useSearchParams: () => navigation.params,
}));

vi.mock("./api", () => ({
  signIn: vi.fn(),
  verifyTwoStep: vi.fn(),
  resendTwoStep: vi.fn(),
  requestCode: vi.fn(),
  verifyCode: vi.fn(),
}));

vi.mock("@/features/school/api", () => ({
  useSchoolBrand: () => ({
    isPending: false,
    isError: false,
    data: {
      name: "Northbridge Academy",
      slug: "northbridge",
      initial: "N",
      address: "northbridge.kenteedu.com",
      read_only: false,
      logo_url: null,
      motto: "",
      colours: null,
    },
  }),
  unavailableReason: () => null,
}));

const account: Account = {
  id: "a1",
  full_name: "Ama Owusu",
  display_title: "Madam Owusu",
  initials: "AO",
  email: "a.owusu@northbridge.edu.gh",
  phone: "+233243301020",
  phone_display: "024 330 1020",
  role: { key: "school_admin", name: "School Admin", data_scope: "all", kind: "staff" },
  permissions: { students: ["view"] },
  enabled_modules: [],
  two_step: {
    enabled: true,
    method: "sms",
    required: true,
    required_reason: "Required for School Admins",
    setup_required: false,
    sms_to: "024 •••• 020",
    authenticator_ready: false,
  },
  password_changed_at: null,
  school: {
    name: "Northbridge Academy",
    slug: "northbridge",
    address: "northbridge.kenteedu.com",
    status: "active",
    read_only: false,
  },
  billing_notice: null,
  setup: { launched: true, required: false },
  calendar: null,
  campuses: null,
  support: null,
};

function renderPage() {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <SignInPage />
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(() => {
  navigation.replace.mockReset();
  navigation.params = new URLSearchParams("next=/students");
});

describe("SignInPage", () => {
  it("explains what's missing before sending anything", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter your email or phone number.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("shows the API's answer and clears the password when the details are wrong", async () => {
    vi.mocked(signIn).mockRejectedValue(
      new ApiError({
        status: 401,
        code: "invalid_credentials",
        message: "That email or phone and password don’t match.",
      }),
    );
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText(/email or phone number/i), "024 330 1020");
    await user.type(screen.getByLabelText(/^password/i), "wrong password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/don’t match/);
    expect(screen.getByLabelText(/^password/i)).toHaveValue("");
  });

  it("asks for the two-step code, then goes where the person was going", async () => {
    vi.mocked(signIn).mockResolvedValue({
      status: "two_step_required",
      method: "sms",
      alternatives: [],
      sent_to: "024 •••• 020",
      expires_in_seconds: 300,
      resend_after_seconds: 30,
    });
    vi.mocked(verifyTwoStep).mockResolvedValue({
      status: "signed_in",
      redirect_to: "/dashboard",
      account,
      csrf_token: "token",
    });
    const user = userEvent.setup();
    const client = renderPage();
    await user.type(screen.getByLabelText(/email or phone number/i), "a.owusu@northbridge.edu.gh");
    await user.type(screen.getByLabelText(/^password/i), "Northbridge#2026");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(signIn).toHaveBeenCalledWith({
      identifier: "a.owusu@northbridge.edu.gh",
      password: "Northbridge#2026",
      remember: true,
    });
    expect(await screen.findByRole("heading", { name: "Enter your code" })).toBeInTheDocument();
    expect(screen.getByText(/024 •••• 020/)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/6-digit code/i), "481 920");
    await user.click(screen.getByRole("button", { name: "Verify" }));

    expect(verifyTwoStep).toHaveBeenCalledWith({
      code: "481920",
      method: "sms",
      trust_device: false,
    });
    expect(navigation.replace).toHaveBeenCalledWith("/students");
    expect(client.getQueryData(["school", "me"])).toEqual(account);
  });
});
