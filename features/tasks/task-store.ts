import { desc } from "drizzle-orm";
import { getDatabase, type DatabaseConnection } from "../../lib/db.ts";
import { tasks } from "../../lib/schema.ts";
import type { TaskInput } from "./task-input.ts";

/** A Task is open or done; the status says which. */
export type Task = {
  id: number;
  title: string;
  notes: string | undefined;
  createdAt: Date;
  updatedAt: Date;
} & ({ status: "open" } | { status: "done" });

export type ListTasksResult = { ok: true; tasks: Task[] } | { ok: false; error: string };

export type CreateTaskResult =
  | { ok: true; task: Task }
  | { ok: false; reason: "constraint" | "unavailable"; message: string };

export type TaskStore = {
  list(): ListTasksResult;
  create(input: TaskInput): CreateTaskResult;
};

type TaskRow = typeof tasks.$inferSelect;

function toTask(row: TaskRow): Task {
  const base = {
    id: row.id,
    title: row.title,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  switch (row.status) {
    case "open":
      return { ...base, status: "open" };
    case "done":
      return { ...base, status: "done" };
    default: {
      const unreachable: never = row.status;
      throw new Error(`Unknown Task status: ${String(unreachable)}`);
    }
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isConstraintError(error: unknown): boolean {
  const code: unknown = error instanceof Error && "code" in error ? error.code : undefined;
  return typeof code === "string" && code.startsWith("SQLITE_CONSTRAINT");
}

/** The Task store on this process's database connection. */
export function getTaskStore(): TaskStore {
  return createTaskStore(getDatabase());
}

/** The only module that reads or writes the Task table. */
export function createTaskStore({ db }: DatabaseConnection): TaskStore {
  return {
    list() {
      try {
        const rows = db.select().from(tasks).orderBy(desc(tasks.id)).all();
        return { ok: true, tasks: rows.map(toTask) };
      } catch (error) {
        return { ok: false, error: describeError(error) };
      }
    },
    create(input) {
      try {
        const row = db
          .insert(tasks)
          .values({ title: input.title, notes: input.notes ?? null })
          .returning()
          .get();
        return { ok: true, task: toTask(row) };
      } catch (error) {
        return {
          ok: false,
          reason: isConstraintError(error) ? "constraint" : "unavailable",
          message: describeError(error),
        };
      }
    },
  };
}
