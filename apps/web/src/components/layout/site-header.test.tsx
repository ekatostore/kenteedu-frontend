import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { mainNav } from "@/config/navigation";

import { SiteHeader } from "./site-header";

vi.mock("next/navigation", () => ({
  usePathname: () => "/pricing",
}));

// No Next.js router exists in unit tests; a plain anchor keeps link behaviour testable.
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a
      href={href}
      {...props}
      // Like next/link: the onClick prop runs first, then the browser navigation is replaced.
      onClick={(event) => {
        props.onClick?.(event);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

describe("SiteHeader", () => {
  it("links home and marks the current page", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: /home$/ })).toHaveAttribute("href", "/");

    const desktopNav = screen.getByRole("navigation", { name: "Main" });
    expect(within(desktopNav).getAllByRole("link")).toHaveLength(mainNav.length);
    expect(within(desktopNav).getByRole("link", { name: "Pricing" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(desktopNav).getByRole("link", { name: "Modules" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("opens the mobile menu as a dialog and closes it when a link is chosen", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    await user.click(screen.getByRole("button", { name: "Open menu" }));

    const dialog = screen.getByRole("dialog", { name: "Main menu" });
    expect(within(dialog).getByRole("link", { name: "Request to join" })).toHaveAttribute(
      "href",
      "/request-to-join",
    );

    await user.click(within(dialog).getByRole("link", { name: "Modules" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the mobile menu with Escape and returns focus to the menu button", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    const trigger = screen.getByRole("button", { name: "Open menu" });
    await user.click(trigger);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
