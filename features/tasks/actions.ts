"use server";

import { revalidatePath } from "next/cache";
import { getTaskStore } from "./task-store.ts";
import { parseTaskInput } from "./task-input.ts";
import type { CreateTaskState } from "./create-task-state.ts";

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
