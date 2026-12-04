import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { NativeSelect } from "./native-select";

describe("NativeSelect", () => {
  it("is a real <select>, so phones open their own picker", async () => {
    const user = userEvent.setup();
    render(
      <>
        <label htmlFor="region">Region</label>
        <NativeSelect id="region" defaultValue="">
          <option value="" disabled>
            Choose a region
          </option>
          <option value="Ashanti">Ashanti</option>
          <option value="Volta">Volta</option>
        </NativeSelect>
      </>,
    );

    const select = screen.getByRole("combobox", { name: "Region" });
    expect(select.tagName).toBe("SELECT");
    expect(select).toHaveValue("");

    await user.selectOptions(select, "Volta");
    expect(select).toHaveValue("Volta");
  });

  it("passes the invalid state to the field for styling and assistive tech", () => {
    render(
      <NativeSelect aria-label="Topic" aria-invalid="true">
        <option value="a">A</option>
      </NativeSelect>,
    );
    expect(screen.getByRole("combobox", { name: "Topic" })).toHaveAttribute("aria-invalid", "true");
  });
});
