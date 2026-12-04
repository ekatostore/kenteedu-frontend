import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/(marketing)/page";
import { coreModules, optionalModules } from "@/config/modules";
import { homeFaqs } from "@/features/marketing/content/faqs";

describe("Home page", () => {
  it("has exactly one H1", () => {
    render(<HomePage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("has every section the header and footer link to", () => {
    const { container } = render(<HomePage />);
    for (const id of ["why", "modules", "how-it-works", "pricing", "faq"]) {
      expect(container.querySelector(`#${id}`), `#${id}`).not.toBeNull();
    }
  });

  it("labels each section with its heading", () => {
    render(<HomePage />);
    expect(
      screen.getByRole("region", { name: "Less paperwork. More teaching." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Simple pricing per student." })).toBeInTheDocument();
  });

  it("lists every core and optional module", () => {
    render(<HomePage />);
    const modules = screen.getByRole("region", { name: /Start with the essentials/ });
    for (const item of [...coreModules, ...optionalModules]) {
      expect(within(modules).getByText(item.name)).toBeInTheDocument();
    }
  });

  it("shows both plans with the yearly saving worked out from the prices", () => {
    render(<HomePage />);
    const pricing = screen.getByRole("region", { name: "Simple pricing per student." });
    expect(within(pricing).getByText("GH₵ 25")).toBeInTheDocument();
    expect(within(pricing).getByText("GH₵ 65")).toBeInTheDocument();
    expect(within(pricing).getByText("Save 13%")).toBeInTheDocument();
    expect(
      within(pricing).getByRole("link", { name: /Request to join on the Yearly plan/ }),
    ).toHaveAttribute("href", "/request-to-join?plan=yearly");
  });

  it("renders the FAQ with the first answer open", () => {
    render(<HomePage />);
    const faq = screen.getByRole("region", { name: "Frequently asked questions" });
    const items = faq.querySelectorAll("details");
    expect(items).toHaveLength(homeFaqs.length);
    expect(items[0]).toHaveAttribute("open");
    expect(items[1]).not.toHaveAttribute("open");
  });
});
