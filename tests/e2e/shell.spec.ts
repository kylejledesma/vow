import { test, expect } from "@playwright/test";

test("redirects to Home and shows the five-tab bar", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/home$/);
  const nav = page.getByRole("navigation", { name: "Primary" });
  for (const tab of ["Home", "Chat", "Schedule", "Tasks", "More"]) {
    await expect(nav.getByRole("link", { name: tab })).toBeVisible();
  }
});

test("More links to People, Venue, Music and Settings", async ({ page }) => {
  await page.goto("/more");
  for (const label of ["People", "Venue", "Music", "Settings"]) {
    await expect(page.getByRole("link", { name: new RegExp(label) })).toBeVisible();
  }
});
