// Drizzle table definitions. `pnpm db:generate` turns changes here into committed migrations.
import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const TASK_STATUSES = ["open", "done"] as const;

/** The Example feature's table. Removing the Example feature removes this and adds a drop migration. */
export const tasks = sqliteTable(
  "tasks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    notes: text("notes"),
    status: text("status", { enum: TASK_STATUSES }).notNull().default("open"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch('subsec') * 1000)`),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch('subsec') * 1000)`),
  },
  (table) => [
    check("tasks_title_not_blank", sql`length(trim(${table.title})) > 0`),
    check("tasks_status_valid", sql`${table.status} in ('open', 'done')`),
  ],
);
