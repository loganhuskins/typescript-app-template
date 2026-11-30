import { expect, test, type Page } from "@playwright/test";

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

  await expect(page.getByRole("status").filter({ hasText: "Task added" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Tasks" })).toContainText(title);
  await expect(page.getByText("No tasks yet")).toBeHidden();

  await page.reload();
  const list = page.getByRole("list", { name: "Tasks" });
  await expect(list).toContainText(title);
  await expect(list).toContainText("semi-skimmed");
});

test("rejects a blank title with a visible error and adds nothing", async ({ page }) => {
  await page.goto("/");
  // Wait for the streamed Task list to render before counting its items.
  await expect(
    page.getByRole("list", { name: "Tasks" }).or(page.getByText("No tasks yet")),
  ).toBeVisible();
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

async function addTask(page: Page, title: string, notes = "") {
  await page.goto("/");
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Notes", { exact: true }).fill(notes);
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("list", { name: "Tasks" })).toContainText(title);
}

function itemFor(page: Page, title: string) {
  return page.getByRole("listitem").filter({ hasText: title });
}

test("edits a Task's title and notes, confirmed after a reload", async ({ page }, testInfo) => {
  const title = `Edit me (${testInfo.project.name})`;
  const renamed = `Edited (${testInfo.project.name})`;
  await addTask(page, title, "before");

  await itemFor(page, title).getByRole("button", { name: /^Edit/ }).click();
  await page.getByLabel("Edit title").fill(renamed);
  await page.getByLabel("Edit notes").fill("after");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByRole("status").filter({ hasText: "Task saved" })).toBeVisible();
  await expect(itemFor(page, renamed)).toContainText("after");

  await page.reload();
  await expect(itemFor(page, renamed)).toContainText("after");
  await expect(itemFor(page, title)).toHaveCount(0);
});

test("shows a validation error when an edit blanks the title", async ({ page }, testInfo) => {
  const title = `Keep me (${testInfo.project.name})`;
  await addTask(page, title);

  await itemFor(page, title).getByRole("button", { name: /^Edit/ }).click();
  await page.getByLabel("Edit title").fill("  ");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByText("Title is required")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.reload();
  await expect(itemFor(page, title)).toBeVisible();
});

test("marks a Task done and open again, confirmed after a reload", async ({ page }, testInfo) => {
  const title = `Toggle me (${testInfo.project.name})`;
  await addTask(page, title);

  await itemFor(page, title)
    .getByRole("button", { name: /^Mark done/ })
    .click();
  await expect(page.getByRole("status").filter({ hasText: "Task marked done" })).toBeVisible();
  await expect(itemFor(page, title)).toContainText("Done");
  await page.reload();
  await expect(itemFor(page, title)).toContainText("Done");

  await itemFor(page, title)
    .getByRole("button", { name: /^Reopen/ })
    .click();
  await expect(page.getByRole("status").filter({ hasText: "Task reopened" })).toBeVisible();
  await page.reload();
  await expect(itemFor(page, title)).toContainText("Open");
});

test("deletes a Task, confirmed after a reload", async ({ page }, testInfo) => {
  const title = `Delete me (${testInfo.project.name})`;
  await addTask(page, title);

  await itemFor(page, title)
    .getByRole("button", { name: /^Delete/ })
    .click();
  await expect(page.getByRole("status").filter({ hasText: "Task deleted" })).toBeVisible();
  await expect(itemFor(page, title)).toHaveCount(0);

  await page.reload();
  await expect(itemFor(page, title)).toHaveCount(0);
});
