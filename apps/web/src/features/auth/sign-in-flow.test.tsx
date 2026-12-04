import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

import { getSchool, searchSchools, type School } from "./api";
import { SignInFlow } from "./sign-in-flow";
import type * as ApiModule from "./api";

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof ApiModule>();
  return {
    ...actual,
    getSchool: vi.fn(),
    searchSchools: vi.fn(),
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
const finder = () => screen.getByRole("searchbox", { name: "School address or name" });

beforeEach(() => {
  vi.mocked(getSchool).mockReset().mockResolvedValue(null);
  vi.mocked(searchSchools).mockReset().mockResolvedValue([]);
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

    const heading = await screen.findByRole("heading", { name: "Sign in at Northbridge Academy" });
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
    expect(
      await screen.findByRole("heading", { name: "Sign in at Accra Grace Academy" }),
    ).toBeVisible();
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
    const heading = await screen.findByRole("heading", { name: "Sign in at Northbridge Academy" });
    expect(heading).not.toHaveFocus();
    expect(screen.getByText("Northbridge Academy")).toBeVisible();
  });

  it("offers the school used last time on this device, straight to its sign-in", () => {
    window.localStorage.setItem("signin.last-school", JSON.stringify(northbridge));
    render(<SignInFlow />);

    expect(screen.getByRole("link", { name: /Continue to Northbridge Academy/ })).toHaveAttribute(
      "href",
      "http://northbridge.localhost:3000/sign-in",
    );
  });
});

describe("SignInFlow — going to the school", () => {
  async function openNorthbridge() {
    vi.mocked(getSchool).mockResolvedValue(northbridge);
    const user = userEvent.setup();
    render(<SignInFlow />);
    await user.type(finder(), "northbridge");
    await user.click(screen.getByRole("button", { name: /Find school/ }));
    await screen.findByRole("heading", { name: "Sign in at Northbridge Academy" });
    return user;
  }

  it("sends the person to their school's own sign-in page and remembers the school", async () => {
    const user = await openNorthbridge();

    const link = screen.getByRole("link", { name: /Continue to Northbridge Academy/ });
    expect(link).toHaveAttribute("href", "http://northbridge.localhost:3000/sign-in");
    expect(screen.getByText(/Bookmark/)).toHaveTextContent(
      "Bookmark northbridge.localhost:3000 to go straight there next time.",
    );

    // jsdom can't open another address: keep the click here, the handler still runs.
    link.addEventListener("click", (event) => event.preventDefault());
    await user.click(link);
    expect(JSON.parse(window.localStorage.getItem("signin.last-school") ?? "null")).toMatchObject({
      slug: "northbridge",
    });
  });

  it("lets the person change school", async () => {
    const user = await openNorthbridge();

    await user.click(screen.getByRole("button", { name: /Change school/ }));

    expect(await screen.findByRole("heading", { name: "Sign in to your school" })).toHaveFocus();
    expect(window.location.search).toBe("");
  });
});
