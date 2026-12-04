import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FilterChips } from "./filter-chips";

describe("FilterChips", () => {
  it("presses the chosen chip and reports a new choice", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <FilterChips
        label="Stage"
        chips={[
          { value: "all", label: "All", count: 14 },
          { value: "new", label: "New", count: 3 },
        ]}
        value="all"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("group", { name: "Stage" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All (14)" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "New (3)" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await user.click(screen.getByRole("button", { name: "New (3)" }));
    expect(onChange).toHaveBeenCalledWith("new");
  });
});
