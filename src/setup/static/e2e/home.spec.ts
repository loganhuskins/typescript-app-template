import { expect, test } from "@playwright/test";

test("the home page renders and every asset loads", async ({ page }) => {
  const failed: string[] = [];
  page.on("requestfailed", (request) => failed.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });
  const assets: string[] = [];
  page.on("response", (response) => {
    const type = response.headers()["content-type"] ?? "";
    if (/css|javascript/.test(type)) assets.push(type);
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
  expect(assets.some((type) => type.includes("css"))).toBe(true);
  expect(assets.some((type) => type.includes("javascript"))).toBe(true);
  expect(failed).toEqual([]);
});

test("the home page responds to a click", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Count" }).click();
  await expect(page.getByText("Clicked 1 times")).toBeVisible();
});

test("the link to the second page works", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "About this App" }).click();
  await expect(page.getByRole("heading", { name: "About" })).toBeVisible();
  await expect(page).toHaveURL(/\/about\/$/);
});
