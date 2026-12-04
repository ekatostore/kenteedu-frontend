import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PricingEstimator } from "./pricing-estimator";

async function enterStudents(value: string) {
  const user = userEvent.setup();
  const input = screen.getByRole("textbox", { name: "Number of students" });
  await user.clear(input);
  if (value) await user.type(input, value);
  return input;
}

describe("PricingEstimator", () => {
  it("starts with an estimate for 500 students", () => {
    render(<PricingEstimator />);
    expect(screen.getByRole("textbox", { name: "Number of students" })).toHaveValue("500");
    // 500 × GH₵ 25 × 3 terms vs 500 × GH₵ 65
    expect(screen.getByText("GH₵ 37,500")).toBeInTheDocument();
    expect(screen.getByText("GH₵ 32,500")).toBeInTheDocument();
  });

  it("compares a year on each plan and shows the saving", async () => {
    render(<PricingEstimator />);
    await enterStudents("650");

    expect(screen.getByText("GH₵ 48,750")).toBeInTheDocument(); // term plan, per year
    expect(screen.getByText("GH₵ 16,250 per term × 3 terms")).toBeInTheDocument();
    expect(screen.getByText("GH₵ 42,250")).toBeInTheDocument(); // yearly plan
    expect(screen.getByText("GH₵ 6,500")).toBeInTheDocument(); // saving
  });

  it("accepts numbers typed with commas", async () => {
    render(<PricingEstimator />);
    await enterStudents("1,200");
    expect(screen.getByText("GH₵ 78,000")).toBeInTheDocument(); // 1,200 × 65
  });

  it("explains invalid input instead of showing a wrong estimate", async () => {
    render(<PricingEstimator />);
    const input = await enterStudents("abc");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/Enter a whole number/);
    expect(screen.getByText(/Enter your number of students to see/)).toBeInTheDocument();
  });

  it("asks very large schools to contact us", async () => {
    render(<PricingEstimator />);
    await enterStudents("9000");
    expect(screen.getByText(/contact us for a quote/)).toBeInTheDocument();
  });

  it("keeps the slider and the number box in sync", () => {
    render(<PricingEstimator />);
    fireEvent.change(screen.getByRole("slider", { name: "Or drag to adjust" }), {
      target: { value: "1000" },
    });
    expect(screen.getByRole("textbox", { name: "Number of students" })).toHaveValue("1000");
  });

  it("carries the plan and student count into the request form", async () => {
    render(<PricingEstimator />);
    await enterStudents("650");
    expect(screen.getByRole("link", { name: /Request to join/ })).toHaveAttribute(
      "href",
      "/request-to-join?plan=yearly&students=650",
    );
  });
});
