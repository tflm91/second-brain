import { randomUUID } from "node:crypto";

import { expect, test, type Page } from "@playwright/test";

import { logIn, openSidebar } from "./session";

const titleField = (page: Page) => page.getByLabel("Titel");
const contentField = (page: Page) => page.getByLabel("Inhalt (Markdown)");
const saveButton = (page: Page) =>
  page.getByRole("button", { name: "Speichern" });
const noteLink = (page: Page, title: string) =>
  page.getByRole("list", { name: "Notizen" }).getByRole("link", {
    name: title,
  });

async function openNotes(page: Page, isMobile: boolean) {
  const sidebar = await openSidebar(page, isMobile);
  await sidebar.getByRole("link", { name: "Notizen" }).click();
  await expect(page).toHaveURL("/notes");
}

async function createNote(page: Page, isMobile: boolean) {
  const sidebar = await openSidebar(page, isMobile);
  await sidebar.getByRole("button", { name: "Neue Notiz" }).click();
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}$/);
  await expect(titleField(page)).toBeVisible();
}

async function save(page: Page) {
  await saveButton(page).click();
  await expect(page.getByText("Gespeichert", { exact: true })).toBeVisible();
}

test.describe("Notes", () => {
  // Unique, because the desktop and mobile runs share one user.
  let title: string;

  test.beforeEach(async ({ page }) => {
    title = `Notiz ${randomUUID()}`;
    await logIn(page);
    await expect(page).toHaveURL("/notes");
  });

  test("creates, lists, edits and deletes a note", async ({
    page,
    isMobile,
  }) => {
    await createNote(page, isMobile);
    await titleField(page).fill(title);
    await contentField(page).fill("# Überschrift\n\nErster Text");
    await save(page);
    await expect(page).toHaveTitle(`${title} – Second Brain`);

    await openNotes(page, isMobile);
    await expect(noteLink(page, title)).toContainText("Erster Text");
    await noteLink(page, title).click();
    await expect(contentField(page)).toHaveValue(
      "# Überschrift\n\nErster Text",
    );

    await contentField(page).fill("Zweiter Text");
    await save(page);
    await page.reload();
    await expect(contentField(page)).toHaveValue("Zweiter Text");
    await openNotes(page, isMobile);
    await expect(noteLink(page, title)).toContainText("Zweiter Text");

    await noteLink(page, title).click();
    await page.getByRole("button", { name: "Löschen" }).click();
    await page.getByRole("button", { name: "Abbrechen" }).click();
    const noteUrl = page.url();
    await page.getByRole("button", { name: "Löschen" }).click();
    await page.getByRole("button", { name: "In den Papierkorb" }).click();
    await expect(page).toHaveURL("/notes");
    await expect(page.getByRole("heading", { name: "Notizen" })).toBeVisible();
    await expect(noteLink(page, title)).toHaveCount(0);

    await page.goto(noteUrl);
    await expect(
      page.getByRole("heading", { name: "Nicht gefunden" }),
    ).toBeVisible();
  });

  test("saves again after returning with the back button", async ({
    page,
    isMobile,
  }) => {
    await createNote(page, isMobile);
    await titleField(page).fill(title);
    await save(page);
    await openNotes(page, isMobile);
    await expect(noteLink(page, title)).toBeVisible();

    await page.goBack();
    await expect(titleField(page)).toHaveValue(title);
    await contentField(page).fill("Nach dem Zurückgehen");
    await save(page);
  });

  test("does not overwrite changes made in another tab", async ({
    page,
    context,
    isMobile,
  }) => {
    await createNote(page, isMobile);
    await titleField(page).fill(title);
    await save(page);

    const other = await context.newPage();
    await other.goto("/notes");
    await noteLink(other, title).click();
    await contentField(other).fill("Aus dem zweiten Tab");
    await save(other);

    await contentField(page).fill("Aus dem ersten Tab");
    await saveButton(page).click();
    await expect(page.locator("#note-error")).toContainText(
      "an anderer Stelle geändert",
    );
    await expect(contentField(page)).toHaveValue("Aus dem ersten Tab");

    await other.reload();
    await expect(contentField(other)).toHaveValue("Aus dem zweiten Tab");
  });

  test("keeps the text when the session has ended", async ({
    page,
    context,
    isMobile,
  }) => {
    await createNote(page, isMobile);
    await contentField(page).fill("Nicht verlieren");
    await context.clearCookies();
    await saveButton(page).click();

    await expect(page.locator("#note-error")).toContainText("angemeldet");
    await expect(contentField(page)).toHaveValue("Nicht verlieren");
  });

  test("answers unknown notes and pages with a way back", async ({ page }) => {
    for (const path of [
      "/notes/does-not-exist",
      `/notes/${randomUUID()}`,
      "/notes?page=abc",
    ]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { name: "Nicht gefunden" }),
      ).toBeVisible();
    }
    await page.getByRole("link", { name: "Zu den Notizen" }).click();
    await expect(page).toHaveURL("/notes");
  });

  test("fits the width of the screen", async ({ page, isMobile }) => {
    await createNote(page, isMobile);
    await titleField(page).fill(title + "x".repeat(200));
    await contentField(page).fill("y".repeat(500));
    await save(page);
    const overflow = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
    expect(await overflow()).toBe(0);
    await openNotes(page, isMobile);
    await expect(noteLink(page, title)).toBeVisible();
    expect(await overflow()).toBe(0);
  });
});
