import { z } from "zod";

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
