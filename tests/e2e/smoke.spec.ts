import { expect, test } from "@playwright/test";

test.describe("Smoke test", () => {
  test("start page renders without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("Second Brain");
    await expect(
      page.getByRole("heading", { level: 1, name: "Second Brain" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    expect(errors).toEqual([]);
  });

  test("does not reveal the framework in response headers", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.headers()["x-powered-by"]).toBeUndefined();
  });
});
