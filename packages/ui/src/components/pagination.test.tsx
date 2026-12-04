import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { pageItems, Pagination, showingText } from "./pagination";

describe("pageItems", () => {
  it("shows every page when there are few", () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3]);
    expect(pageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps the ends and the pages around the current one", () => {
    expect(pageItems(1, 12)).toEqual([1, 2, 3, 4, "gap", 12]);
    expect(pageItems(6, 12)).toEqual([1, "gap", 5, 6, 7, "gap", 12]);
    expect(pageItems(12, 12)).toEqual([1, "gap", 9, 10, 11, 12]);
  });
});

describe("showingText", () => {
  it("matches the list footer on 02/11", () => {
    expect(showingText(1, 6, 14, "requests")).toBe("Showing 1–6 of 14 requests");
    expect(showingText(3, 6, 14, "requests")).toBe("Showing 13–14 of 14 requests");
    expect(showingText(1, 25, 0, "requests")).toBe("No requests");
  });
});

describe("Pagination", () => {
  it("marks the current page and moves between pages", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={2}
        pageSize={6}
        count={14}
        totalPages={3}
        noun="requests"
        onPageChange={onPageChange}
      />,
    );
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
    await user.click(screen.getByRole("button", { name: "Page 1" }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
  });

  it("hides the page buttons when everything fits on one page", () => {
    render(
      <Pagination
        page={1}
        pageSize={25}
        count={4}
        totalPages={1}
        noun="requests"
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Showing 1–4 of 4 requests")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});
