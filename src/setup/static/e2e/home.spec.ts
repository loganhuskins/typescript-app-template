import { expect, test } from "@playwright/test";

test("the home page responds to a click and links to the second page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();

  await page.getByRole("button", { name: "Count" }).click();
  await expect(page.getByText("Clicked 1 times")).toBeVisible();

  await page.getByRole("link", { name: "About this App" }).click();
  await expect(page.getByRole("heading", { name: "About" })).toBeVisible();
  await expect(page).toHaveURL(/\/about\/$/);
});
