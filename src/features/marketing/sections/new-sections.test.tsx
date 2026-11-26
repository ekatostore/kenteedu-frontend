import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { BeforeAfter } from "./before-after";
import { Downloads } from "./downloads";
import { OnboardingSteps } from "./onboarding-steps";
import { ParentMessages } from "./parent-messages";
import { ProductTour } from "./product-tour";

describe("ProductTour", () => {
  it("shows one role at a time and switches with a click or the arrow keys", async () => {
    const user = userEvent.setup();
    render(<ProductTour />);

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Head teacher",
      "Teacher",
      "Accounts office",
      "Parent",
    ]);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("The whole school at a glance.");

    await user.click(screen.getByRole("tab", { name: "Parent" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Parents see what matters.");

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Accounts office" })).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Know who has paid");
  });

  it("describes each mock-up screen as one image", () => {
    render(<ProductTour />);
    expect(screen.getByRole("img", { name: /Example head teacher dashboard/ })).toBeVisible();
  });
});

describe("ParentMessages", () => {
  it("shows the chosen SMS on the phone with its length", async () => {
    const user = userEvent.setup();
    render(<ParentMessages />);

    const panel = () => screen.getByRole("tabpanel");
    expect(panel()).toHaveTextContent("was marked absent today");

    await user.click(screen.getByRole("tab", { name: /Fees reminder/ }));
    expect(panel()).toHaveTextContent("fees balance is GHS 450.00");
    expect(within(panel()).getByText("1 SMS · 144 characters")).toBeVisible();
  });
});

describe("Downloads", () => {
  it("links each file with a download name and a full description", () => {
    render(<Downloads />);

    expect(
      screen.getByRole("link", { name: "Download the sample report card (PDF, 49 KB)" }),
    ).toHaveAttribute("download", "sample-report-card.pdf");
    expect(
      screen.getByRole("link", { name: "Download the template (Excel, 22 KB)" }),
    ).toHaveAttribute("href", "/downloads/student-import-template.xlsx");
  });
});

describe("BeforeAfter", () => {
  it("compares each everyday job, labelled for screen readers on every screen size", () => {
    render(<BeforeAfter />);

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(5);
    for (const row of rows) {
      expect(within(row).getByRole("heading", { level: 3 })).toBeInTheDocument();
      expect(row).toHaveTextContent("Before");
      expect(row).toHaveTextContent(/With /);
    }
    expect(screen.getByRole("heading", { name: "Report cards" })).toBeInTheDocument();
  });
});

describe("OnboardingSteps", () => {
  it("says who does each step and roughly how long it takes", () => {
    render(<OnboardingSteps />);

    const steps = within(screen.getAllByRole("list")[0] as HTMLElement).getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(steps[0]).toHaveTextContent("You");
    expect(steps[1]).toHaveTextContent("Our team");
    expect(steps[1]).toHaveTextContent("Within 1 working day");
    expect(screen.getByRole("link", { name: /Import template/ })).toHaveAttribute(
      "href",
      "/#downloads",
    );
  });
});
