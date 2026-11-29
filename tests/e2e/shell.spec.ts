import { test, expect } from "@playwright/test";

test("unauthenticated visitors are sent to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Vow" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
});

test("an invalid invite link shows an error, not a crash", async ({ page }) => {
  await page.goto("/join/not-a-real-token");
  await expect(page.getByText("This invite isn't valid")).toBeVisible();
});
