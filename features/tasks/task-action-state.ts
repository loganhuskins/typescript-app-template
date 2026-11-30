import type { FieldErrors } from "./task-input.ts";

/** What a Task's edit, status and delete controls show after a submit. */
export type TaskActionState =
  | { status: "idle" }
  | { status: "success"; message: string }
  | {
      status: "error";
      /** Always set: what went wrong, for people and assistive technology. */
      message: string;
      fieldErrors: FieldErrors;
      /** The values the person submitted, so a failed edit keeps their text. */
      values: { title: string; notes: string } | undefined;
    };

export const idleTaskActionState: TaskActionState = { status: "idle" };
