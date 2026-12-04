import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Switch } from "./switch";

describe("Switch", () => {
  it("is a named switch that reports the flipped value", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch label="Offer Term plan" checked onCheckedChange={onCheckedChange} />);
    const control = screen.getByRole("switch", { name: "Offer Term plan" });
    expect(control).toHaveAttribute("aria-checked", "true");
    await user.click(control);
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });
});
