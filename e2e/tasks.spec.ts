import { expect, test } from "@playwright/test";

// Tasks share one database, so the suite runs serially: the desktop project first (on a fresh
// database), then the mobile project.
test.describe.configure({ mode: "serial" });

test("shows the empty state before any Task exists", async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop",
    "The empty state is only observable on the fresh database the desktop project starts with.",
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Tasks", exact: true })).toBeVisible();
  await expect(page.getByText("No tasks yet")).toBeVisible();
});

test("creates a Task and still shows it after a reload", async ({ page }, testInfo) => {
  const title = `Buy milk (${testInfo.project.name})`;
  await page.goto("/");

  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Notes").fill("semi-skimmed");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByRole("status")).toContainText("Task added");
  await expect(page.getByRole("list", { name: "Tasks" })).toContainText(title);
  await expect(page.getByText("No tasks yet")).toBeHidden();

  await page.reload();
  const list = page.getByRole("list", { name: "Tasks" });
  await expect(list).toContainText(title);
  await expect(list).toContainText("semi-skimmed");
});

test("rejects a blank title with a visible error and adds nothing", async ({ page }) => {
  await page.goto("/");
  const before = await page.getByRole("listitem").count();

  await page.getByLabel("Title").fill("   ");
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.locator("#title-error")).toHaveText("Title is required");
  await expect(page.getByLabel("Title")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("listitem")).toHaveCount(before);
});

test("rejects a too-long title with a visible error", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Title").fill("a".repeat(121));
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.locator("#title-error")).toContainText("at most 120 characters");
});
