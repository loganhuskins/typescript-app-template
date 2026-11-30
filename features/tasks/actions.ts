"use server";

import { revalidatePath } from "next/cache";
import { getTaskStore } from "./task-store.ts";
import { parseTaskId, parseTaskInput, parseTaskStatus } from "./task-input.ts";
import type { CreateTaskState } from "./create-task-state.ts";
import type { TaskActionState } from "./task-action-state.ts";
import type { DeleteTaskResult, UpdateTaskResult } from "./task-store.ts";

const NOT_FOUND_MESSAGE = "That task no longer exists. The list has been refreshed.";
const UNAVAILABLE_MESSAGE = "The change could not be saved. Try again.";

function failure(message: string, values?: { title: string; notes: string }): TaskActionState {
  return { status: "error", message, fieldErrors: {}, values };
}

/** Turn a store result into the state to show, revalidating whenever the list may have changed. */
function settle(
  result: UpdateTaskResult | DeleteTaskResult,
  successMessage: string,
  values?: { title: string; notes: string },
): TaskActionState {
  if (result.ok) {
    revalidatePath("/");
    return { status: "success", message: successMessage };
  }
  switch (result.reason) {
    case "not-found":
      revalidatePath("/");
      return failure(NOT_FOUND_MESSAGE, values);
    case "constraint":
    case "unavailable":
      return failure(UNAVAILABLE_MESSAGE, values);
    default: {
      const unreachable: never = result;
      throw new Error(`Unknown result: ${JSON.stringify(unreachable)}`);
    }
  }
}

export async function updateTaskAction(
  _previous: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const values = { title: textField(formData, "title"), notes: textField(formData, "notes") };
  const id = parseTaskId(formData.get("id"));
  if (!id.ok) return failure("That task could not be found.", values);
  const parsed = parseTaskInput(values);
  if (!parsed.ok) {
    return {
      status: "error",
      message: "Fix the highlighted fields and try again.",
      fieldErrors: parsed.fieldErrors,
      values,
    };
  }
  return settle(getTaskStore().update(id.id, parsed.input), "Task saved", values);
}

export async function setTaskStatusAction(
  _previous: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const id = parseTaskId(formData.get("id"));
  const status = parseTaskStatus(formData.get("status"));
  if (!id.ok || !status.ok) return failure("That change was not understood.");
  const message = status.status === "done" ? "Task marked done" : "Task reopened";
  return settle(getTaskStore().setStatus(id.id, status.status), message);
}

export async function deleteTaskAction(
  _previous: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const id = parseTaskId(formData.get("id"));
  if (!id.ok) return failure("That task could not be found.");
  return settle(getTaskStore().delete(id.id), "Task deleted");
}

function textField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function createTaskAction(
  _previous: CreateTaskState,
  formData: FormData,
): Promise<CreateTaskState> {
  const values = { title: textField(formData, "title"), notes: textField(formData, "notes") };
  const parsed = parseTaskInput(values);
  if (!parsed.ok) {
    return { status: "error", fieldErrors: parsed.fieldErrors, message: undefined, values };
  }

  const created = getTaskStore().create(parsed.input);
  if (!created.ok) {
    return {
      status: "error",
      fieldErrors: {},
      message: "The task could not be saved. Try again.",
      values,
    };
  }

  revalidatePath("/");
  return { status: "success", taskId: created.task.id };
}
