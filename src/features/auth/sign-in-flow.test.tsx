import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

import {
  getSchool,
  requestPasswordReset,
  requestSignInCode,
  searchSchools,
  signInWithPassword,
  verifySignInCode,
  type School,
} from "./api";
import { SignInFlow } from "./sign-in-flow";
import type * as ApiModule from "./api";

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof ApiModule>();
  return {
    ...actual,
    getSchool: vi.fn(),
    searchSchools: vi.fn(),
    signInWithPassword: vi.fn(),
    requestSignInCode: vi.fn(),
    verifySignInCode: vi.fn(),
    requestPasswordReset: vi.fn(),
  };
});

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const northbridge: School = {
  slug: "northbridge",
  name: "Northbridge Academy",
  town: "East Legon",
  region: "Greater Accra",
};
const accraGrace: School = {
  slug: "accragrace",
  name: "Accra Grace Academy",
  town: "Madina",
  region: "Greater Accra",
};
const redirect = { redirectTo: "http://northbridge.localhost:3000/dashboard" };

const finder = () => screen.getByRole("searchbox", { name: "School address or name" });
const passwordField = () => screen.getByLabelText(/^Password/);

beforeEach(() => {
  vi.mocked(getSchool).mockReset().mockResolvedValue(null);
  vi.mocked(searchSchools).mockReset().mockResolvedValue([]);
  vi.mocked(signInWithPassword).mockReset().mockResolvedValue(redirect);
  vi.mocked(requestSignInCode).mockReset();
  vi.mocked(verifySignInCode).mockReset();
  vi.mocked(requestPasswordReset).mockReset().mockResolvedValue(undefined);
  window.localStorage.clear();
  window.history.replaceState(null, "", "/sign-in");
});

describe("SignInFlow — finding the school", () => {
  it("asks for an address or name before searching", async () => {
    const user = userEvent.setup();
    render(<SignInFlow />);

    await user.click(screen.getByRole("button", { name: /Find school/ }));

    expect(await screen.findByText("Enter your school’s address or name.")).toBeInTheDocument();
    expect(finder()).toHaveFocus();
    expect(searchSchools).not.toHaveBeenCalled();
  });

  it("goes straight to the school when its address is typed", async () => {
    vi.mocked(getSchool).mockResolvedValue(northbridge);
    const user = userEvent.setup();
    render(<SignInFlow />);

    await user.type(finder(), "https://northbridge.localhost:3000");
    await user.click(screen.getByRole("button", { name: /Find school/ }));

    const heading = await screen.findByRole("heading", { name: "Akwaaba — welcome back" });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(getSchool).toHaveBeenCalledWith("northbridge", expect.anything());
    expect(window.location.search).toBe("?school=northbridge");
  });

  it("lists matches for a school name", async () => {
    vi.mocked(searchSchools).mockResolvedValue([accraGrace]);
    const user = userEvent.setup();
    render(<SignInFlow />);

    await user.type(finder(), "Accra Grace");
    await user.click(screen.getByRole("button", { name: /Find school/ }));

    const results = await screen.findByRole("heading", { name: "1 school found" });
    await waitFor(() => expect(results).toHaveFocus());
    expect(getSchool).not.toHaveBeenCalled(); // a name, not an address

    await user.click(screen.getByRole("button", { name: /Accra Grace Academy/ }));
    expect(await screen.findByRole("heading", { name: "Akwaaba — welcome back" })).toBeVisible();
  });

  it("explains what to do when nothing matches", async () => {
    const user = userEvent.setup();
    render(<SignInFlow />);

    await user.type(finder(), "Zzz Academy");
    await user.click(screen.getByRole("button", { name: /Find school/ }));

    expect(
      await screen.findByRole("heading", { name: "No school matches “Zzz Academy”" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Request to join" })).toHaveAttribute(
      "href",
      "/request-to-join",
    );
  });

  it("shows a service error without losing what was typed", async () => {
    vi.mocked(searchSchools).mockRejectedValue(
      new ApiError({ status: 503, code: "service_unavailable", message: "Service down." }),
    );
    const user = userEvent.setup();
    render(<SignInFlow />);

    await user.type(finder(), "Accra Grace");
    await user.click(screen.getByRole("button", { name: /Find school/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Service down.");
    expect(finder()).toHaveValue("Accra Grace");
  });

  it("opens the school named in a ?school= link, without stealing focus", async () => {
    vi.mocked(getSchool).mockResolvedValue(northbridge);
    window.history.replaceState(null, "", "/sign-in?school=northbridge");
    render(<SignInFlow />);

    expect(screen.getByRole("status")).toHaveTextContent("Finding your school…");
    const heading = await screen.findByRole("heading", { name: "Akwaaba — welcome back" });
    expect(heading).not.toHaveFocus();
    expect(screen.getByText("Northbridge Academy")).toBeVisible();
  });

  it("offers the school used last time on this device", async () => {
    window.localStorage.setItem("signin.last-school", JSON.stringify(northbridge));
    const user = userEvent.setup();
    render(<SignInFlow />);

    await user.click(screen.getByRole("button", { name: /Continue to Northbridge Academy/ }));
    expect(await screen.findByRole("heading", { name: "Akwaaba — welcome back" })).toBeVisible();
  });
});

describe("SignInFlow — signing in", () => {
  beforeEach(() => {
    window.localStorage.setItem("signin.last-school", JSON.stringify(northbridge));
  });

  async function openPasswordScreen() {
    const user = userEvent.setup();
    render(<SignInFlow />);
    await user.click(screen.getByRole("button", { name: /Continue to Northbridge Academy/ }));
    await screen.findByRole("heading", { name: "Akwaaba — welcome back" });
    return user;
  }

  it("signs in with a password and remembers the school", async () => {
    window.localStorage.clear();
    vi.mocked(getSchool).mockResolvedValue(northbridge);
    const user = userEvent.setup();
    render(<SignInFlow />);
    await user.type(finder(), "northbridge");
    await user.click(screen.getByRole("button", { name: /Find school/ }));
    await screen.findByRole("heading", { name: "Akwaaba — welcome back" });

    await user.type(
      screen.getByRole("textbox", { name: "Email or phone number" }),
      "k.asiedu@northbridge.edu.gh",
    );
    await user.type(passwordField(), "correct horse");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { name: "You’re signed in" })).toHaveFocus();
    expect(signInWithPassword).toHaveBeenCalledWith(
      northbridge,
      { identifier: "k.asiedu@northbridge.edu.gh", password: "correct horse", remember: false },
      expect.anything(),
    );
    expect(JSON.parse(window.localStorage.getItem("signin.last-school") ?? "{}")).toMatchObject({
      slug: "northbridge",
    });
  });

  it("keeps the email but clears the password when the details are wrong", async () => {
    vi.mocked(signInWithPassword).mockRejectedValue(
      new ApiError({
        status: 401,
        code: "invalid_credentials",
        message: "The email, phone number or password is incorrect.",
      }),
    );
    const user = await openPasswordScreen();
    const identifier = screen.getByRole("textbox", { name: "Email or phone number" });

    await user.type(identifier, "024 813 5520");
    await user.type(passwordField(), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The email, phone number or password is incorrect.",
    );
    expect(identifier).toHaveValue("024 813 5520");
    await waitFor(() => expect(passwordField()).toHaveFocus());
    expect(passwordField()).toHaveValue("");
  });

  it("signs in with an SMS code, carrying the phone number over", async () => {
    vi.mocked(requestSignInCode).mockResolvedValue({
      sentTo: "024 ••• ••20",
      resendAfterSeconds: 30,
    });
    vi.mocked(verifySignInCode)
      .mockRejectedValueOnce(
        new ApiError({
          status: 400,
          code: "invalid_code",
          message: "Wrong code.",
          fieldErrors: { code: ["That code isn’t right or has expired."] },
        }),
      )
      .mockResolvedValueOnce(redirect);
    const user = await openPasswordScreen();

    await user.type(screen.getByRole("textbox", { name: "Email or phone number" }), "0248135520");
    await user.click(screen.getByRole("button", { name: /Sign in with a code by SMS/ }));

    const phone = await screen.findByRole("textbox", { name: "Phone number" });
    expect(phone).toHaveValue("0248135520");
    await user.click(screen.getByRole("button", { name: /Send code/ }));

    expect(await screen.findByRole("heading", { name: "Enter your code" })).toHaveFocus();
    expect(screen.getByText("024 ••• ••20")).toBeVisible();
    expect(screen.getByRole("button", { name: /Send a new code in 0:30/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    const code = screen.getByRole("textbox", { name: "6-digit code" });
    await user.type(code, "111111");
    await user.click(screen.getByRole("button", { name: /Verify and sign in/ }));
    expect(await screen.findByText("That code isn’t right or has expired.")).toBeVisible();

    await user.type(code, "123 456");
    await user.click(screen.getByRole("button", { name: /Verify and sign in/ }));
    expect(await screen.findByRole("heading", { name: "You’re signed in" })).toBeVisible();
    expect(verifySignInCode).toHaveBeenLastCalledWith(
      northbridge,
      { phone: "0248135520", code: "123456" },
      expect.anything(),
    );
  });

  it("confirms a password reset without saying whether the account exists", async () => {
    const user = await openPasswordScreen();

    await user.type(
      screen.getByRole("textbox", { name: "Email or phone number" }),
      "parent@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Forgot password?" }));
    const field = await screen.findByRole("textbox", { name: "Email or phone number" });
    expect(field).toHaveValue("parent@example.com");
    await user.click(screen.getByRole("button", { name: /Send reset instructions/ }));

    expect(await screen.findByRole("heading", { name: "Check your email" })).toHaveFocus();
    expect(screen.getByText(/If/)).toHaveTextContent(
      "If parent@example.com belongs to an account at Northbridge Academy",
    );
  });

  it("lets the person change school", async () => {
    const user = await openPasswordScreen();

    await user.click(screen.getByRole("button", { name: /Change school/ }));

    expect(await screen.findByRole("heading", { name: "Sign in to your school" })).toHaveFocus();
    expect(window.location.search).toBe("");
  });
});
