import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Checkbox } from "./checkbox";
import { Field, FieldSet } from "./field";
import { Input } from "./input";
import { RadioCard } from "./radio-card";

describe("Field", () => {
  it("labels the control", () => {
    render(<Field label="School name">{(control) => <Input {...control} />}</Field>);
    expect(screen.getByRole("textbox", { name: "School name" })).toBeInTheDocument();
  });

  it("marks required controls for assistive tech without reading the asterisk", () => {
    render(
      <Field label="School name" required>
        {(control) => <Input {...control} />}
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "School name" });
    expect(input).toHaveAttribute("aria-required", "true");
  });

  it("describes the control with its hint and error, error first", () => {
    render(
      <Field label="Email" hint="We’ll send the confirmation here." error="Enter a valid email">
        {(control) => <Input {...control} type="email" />}
      </Field>,
    );

    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(
      "Enter a valid email We’ll send the confirmation here.",
    );
  });

  it("is valid and undescribed by default", () => {
    render(<Field label="City">{(control) => <Input {...control} />}</Field>);
    const input = screen.getByRole("textbox", { name: "City" });
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
  });
});

describe("FieldSet", () => {
  it("groups radio cards under the legend", () => {
    render(
      <FieldSet legend="Which plan are you interested in?">
        <RadioCard name="plan" value="term" title="Term plan" />
        <RadioCard name="plan" value="yearly" title="Yearly plan" />
      </FieldSet>,
    );

    const group = screen.getByRole("group", { name: "Which plan are you interested in?" });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Term plan/ })).toBeInTheDocument();
  });
});

describe("Checkbox", () => {
  it("is labelled and described", () => {
    render(<Checkbox label="Hostel / boarding" description="For boarding schools" />);
    const checkbox = screen.getByRole("checkbox", { name: "Hostel / boarding" });
    expect(checkbox).toHaveAccessibleDescription("For boarding schools");
  });
});
