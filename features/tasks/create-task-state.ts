import type { FieldErrors } from "./task-input.ts";

/** What the create form shows after a submit. */
export type CreateTaskState =
  | { status: "idle" }
  | { status: "success"; taskId: number }
  | {
      status: "error";
      fieldErrors: FieldErrors;
      /** Set when the failure is not about a field, for example the database being unavailable. */
      message: string | undefined;
      values: { title: string; notes: string };
    };

export const idleCreateTaskState: CreateTaskState = { status: "idle" };
