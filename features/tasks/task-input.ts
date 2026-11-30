import { z } from "zod";
import { TASK_STATUSES } from "../../lib/schema.ts";

export type TaskStatus = (typeof TASK_STATUSES)[number];

const taskIdSchema = z.coerce.number().int().positive();
const taskStatusSchema = z.enum(TASK_STATUSES);

export type ParseTaskIdResult = { ok: true; id: number } | { ok: false };
export type ParseTaskStatusResult = { ok: true; status: TaskStatus } | { ok: false };

/** Validate a Task id submitted as form text. */
export function parseTaskId(raw: unknown): ParseTaskIdResult {
  if (typeof raw !== "string" || raw.trim() === "") return { ok: false };
  const parsed = taskIdSchema.safeParse(raw);
  return parsed.success ? { ok: true, id: parsed.data } : { ok: false };
}

/** Validate a Task status submitted as form text. */
export function parseTaskStatus(raw: unknown): ParseTaskStatusResult {
  const parsed = taskStatusSchema.safeParse(raw);
  return parsed.success ? { ok: true, status: parsed.data } : { ok: false };
}

export const TITLE_MAX_LENGTH = 120;
export const NOTES_MAX_LENGTH = 2000;

const taskInputSchema = z.object({
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(1, "Title is required")
    .max(TITLE_MAX_LENGTH, `Title must be at most ${TITLE_MAX_LENGTH} characters`),
  notes: z
    .string()
    .trim()
    .max(NOTES_MAX_LENGTH, `Notes must be at most ${NOTES_MAX_LENGTH} characters`)
    .optional(),
});

/** What a person supplies when creating a Task. Empty notes are left out. */
export type TaskInput = { title: string; notes?: string };

export type FieldErrors = Partial<Record<"title" | "notes", string>>;

export type ParseTaskInputResult =
  | { ok: true; input: TaskInput }
  | { ok: false; fieldErrors: FieldErrors };

/** Validate raw values (for example from a form) into a TaskInput. */
export function parseTaskInput(raw: unknown): ParseTaskInputResult {
  const parsed = taskInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if ((field === "title" || field === "notes") && fieldErrors[field] === undefined) {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, fieldErrors };
  }
  const { title, notes } = parsed.data;
  return { ok: true, input: notes ? { title, notes } : { title } };
}
