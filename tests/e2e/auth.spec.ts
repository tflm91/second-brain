import { expect, test, type Page } from "@playwright/test";

const email = process.env.E2E_EMAIL ?? "";
const password = process.env.E2E_PASSWORD ?? "";

async function logIn(page: Page, credentials = { email, password }) {
  await page.goto("/login");
  await page.getByLabel("E-Mail-Adresse").fill(credentials.email);
  await page.getByLabel("Passwort").fill(credentials.password);
  await page.getByRole("button", { name: "Anmelden" }).click();
}

const notesHeading = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "Notizen" });

test.describe("Authentication", () => {
  for (const path of ["/", "/notes", "/does-not-exist"]) {
    test(`redirects visitors from ${path} to the login page`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page).toHaveURL("/login");
      await expect(page.getByLabel("Passwort")).toBeVisible();
    });
  }

  test("logs in, stays logged in and logs out", async ({ page }) => {
    await logIn(page);
    await expect(page).toHaveURL("/notes");
    await expect(notesHeading(page)).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();

    await page.reload();
    await expect(notesHeading(page)).toBeVisible();

    await page.goto("/login");
    await expect(page).toHaveURL("/notes");

    await page.getByRole("button", { name: "Abmelden" }).click();
    await expect(page).toHaveURL("/login");
    await page.goto("/notes");
    await expect(page).toHaveURL("/login");
  });

  test("keeps the session out of reach of scripts", async ({
    page,
    context,
  }) => {
    await logIn(page);
    await expect(page).toHaveURL("/notes");

    const session = (await context.cookies()).filter(({ name }) =>
      name.startsWith("sb-"),
    );
    expect(session.length).toBeGreaterThan(0);
    for (const cookie of session) {
      expect(cookie).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
      });
    }
    expect(await page.evaluate(() => document.cookie)).toBe("");
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test("shows the same error for a wrong password and an unknown account", async ({
    page,
  }) => {
    for (const address of [email, "nobody@example.test"]) {
      await logIn(page, { email: address, password: "wrong-password" });
      // Not by role: Next.js has an "alert" element of its own.
      await expect(page.locator("#login-error")).toHaveText(
        "E-Mail-Adresse oder Passwort ist falsch.",
      );
      await expect(page).toHaveURL("/login");
      await expect(page.getByLabel("E-Mail-Adresse")).toHaveValue(address);
    }
  });
});
