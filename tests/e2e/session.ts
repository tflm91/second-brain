import type { Page } from "@playwright/test";

/** The user created in global-setup.ts. All tests of a run share it. */
export const email = process.env.E2E_EMAIL ?? "";
export const password = process.env.E2E_PASSWORD ?? "";

export async function logIn(page: Page, credentials = { email, password }) {
  await page.goto("/login");
  await page.getByLabel("E-Mail-Adresse").fill(credentials.email);
  await page.getByLabel("Passwort").fill(credentials.password);
  await page.getByRole("button", { name: "Anmelden" }).click();
}

/** On small screens the sidebar is a menu that has to be opened first. */
export async function openSidebar(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: "Menü öffnen" }).click();
  return isMobile
    ? page.getByRole("dialog", { name: "Menü" })
    : page.getByRole("complementary");
}
