import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "./login-form";

describe("LoginForm", () => {
  it("shows the error and keeps the email address, but not the password", async () => {
    const action = vi.fn(async (_previous: unknown, formData: FormData) => ({
      email: String(formData.get("email")),
      message: "E-Mail-Adresse oder Passwort ist falsch.",
    }));
    render(<LoginForm action={action} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("E-Mail-Adresse"), {
      target: { value: "alice@example.test" },
    });
    fireEvent.change(screen.getByLabelText("Passwort"), {
      target: { value: "wrong" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Anmelden" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "E-Mail-Adresse oder Passwort ist falsch.",
    );
    expect(screen.getByLabelText("E-Mail-Adresse")).toHaveValue(
      "alice@example.test",
    );
    expect(screen.getByLabelText("Passwort")).toHaveValue("");
    expect(action).toHaveBeenCalledOnce();
  });
});
