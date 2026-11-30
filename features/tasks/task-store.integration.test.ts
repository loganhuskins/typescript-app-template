import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openDatabase, type DatabaseConnection } from "../../lib/db";
import { createTaskStore } from "./task-store";

let dir: string;

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "task-store-"));
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

function openMigrated(file: string): DatabaseConnection {
  const connection = openDatabase(join(dir, file));
  migrate(connection.db, { migrationsFolder: "./drizzle" });
  return connection;
}

describe("migrations", () => {
  it("apply to an empty database file and leave an empty Task list", () => {
    const connection = openMigrated("empty.db");
    expect(createTaskStore(connection).list()).toEqual({ ok: true, tasks: [] });
    connection.sqlite.close();
  });
});

describe("Task store", () => {
  it("lists a created Task as open, with timestamps", () => {
    const connection = openMigrated("create.db");
    const store = createTaskStore(connection);

    const created = store.create({ title: "Buy milk", notes: "semi-skimmed" });
    expect(created.ok).toBe(true);

    const listed = store.list();
    expect(listed.ok).toBe(true);
    if (listed.ok) {
      expect(listed.tasks).toHaveLength(1);
      expect(listed.tasks[0]).toMatchObject({
        title: "Buy milk",
        notes: "semi-skimmed",
        status: "open",
      });
      expect(listed.tasks[0]?.createdAt).toBeInstanceOf(Date);
      expect(listed.tasks[0]?.updatedAt).toBeInstanceOf(Date);
    }
    connection.sqlite.close();
  });

  it("stores a Task without notes as having no notes", () => {
    const connection = openMigrated("nonotes.db");
    const store = createTaskStore(connection);
    store.create({ title: "No notes" });
    const listed = store.list();
    if (listed.ok) expect(listed.tasks[0]?.notes).toBeUndefined();
    else expect.unreachable();
    connection.sqlite.close();
  });

  it("lists the newest Task first", () => {
    const connection = openMigrated("order.db");
    const store = createTaskStore(connection);
    store.create({ title: "first" });
    store.create({ title: "second" });
    const listed = store.list();
    if (listed.ok) expect(listed.tasks.map((t) => t.title)).toEqual(["second", "first"]);
    else expect.unreachable();
    connection.sqlite.close();
  });

  it("returns a constraint failure instead of throwing when the database refuses a Task", () => {
    const connection = openMigrated("constraint.db");
    const store = createTaskStore(connection);
    const result = store.create({ title: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("constraint");
    connection.sqlite.close();
  });

  it("keeps Tasks after the file is closed and reopened", () => {
    const first = openMigrated("persist.db");
    createTaskStore(first).create({ title: "Survives" });
    first.sqlite.close();

    const second = openMigrated("persist.db");
    const listed = createTaskStore(second).list();
    if (listed.ok) expect(listed.tasks.map((t) => t.title)).toEqual(["Survives"]);
    else expect.unreachable();
    second.sqlite.close();
  });
});
