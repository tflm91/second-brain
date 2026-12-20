import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Welcome } from "./welcome";

describe("Welcome", () => {
  it("shows the app name as the main heading", () => {
    render(<Welcome />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Second Brain" }),
    ).toBeInTheDocument();
  });

  it("renders the shadcn button as an accessible link", () => {
    render(<Welcome />);
    const link = screen.getByRole("link", { name: "Projekt auf GitHub" });
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/tflm91/second-brain",
    );
    expect(link).toHaveAttribute("data-slot", "button");
  });
});
