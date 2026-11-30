import { desc, eq } from "drizzle-orm";
import { getDatabase, type DatabaseConnection } from "../../lib/db.ts";
import { tasks } from "../../lib/schema.ts";
import type { TaskInput, TaskStatus } from "./task-input.ts";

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

/** Result of changing an existing Task; `not-found` means no Task has that id. */
export type UpdateTaskResult =
  | { ok: true; task: Task }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "constraint" | "unavailable"; message: string };

export type DeleteTaskResult =
  | { ok: true }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "unavailable"; message: string };

export type TaskStore = {
  list(): ListTasksResult;
  create(input: TaskInput): CreateTaskResult;
  /** Replace a Task's title and notes; notes left out are cleared. */
  update(id: number, input: TaskInput): UpdateTaskResult;
  setStatus(id: number, status: TaskStatus): UpdateTaskResult;
  delete(id: number): DeleteTaskResult;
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
  function change(id: number, values: Partial<typeof tasks.$inferInsert>): UpdateTaskResult {
    try {
      const row = db
        .update(tasks)
        .set({ ...values, updatedAt: new Date() })
        .where(eq(tasks.id, id))
        .returning()
        .get();
      return row ? { ok: true, task: toTask(row) } : { ok: false, reason: "not-found" };
    } catch (error) {
      return {
        ok: false,
        reason: isConstraintError(error) ? "constraint" : "unavailable",
        message: describeError(error),
      };
    }
  }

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
    update(id, input) {
      return change(id, { title: input.title, notes: input.notes ?? null });
    },
    setStatus(id, status) {
      return change(id, { status });
    },
    delete(id) {
      try {
        const row = db.delete(tasks).where(eq(tasks.id, id)).returning().get();
        return row ? { ok: true } : { ok: false, reason: "not-found" };
      } catch (error) {
        return { ok: false, reason: "unavailable", message: describeError(error) };
      }
    },
  };
}
