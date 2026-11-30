"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { createTaskAction } from "./actions";
import { idleCreateTaskState } from "./create-task-state";
import { NOTES_MAX_LENGTH, TITLE_MAX_LENGTH } from "./task-input";

export function CreateTaskForm() {
  const [state, formAction, pending] = useActionState(createTaskAction, idleCreateTaskState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : { title: "", notes: "" };

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <Input
          id="title"
          name="title"
          defaultValue={values.title}
          autoComplete="off"
          aria-invalid={fieldErrors.title ? true : undefined}
          aria-describedby={fieldErrors.title ? "title-error" : undefined}
          maxLength={TITLE_MAX_LENGTH + 20}
        />
        {fieldErrors.title ? (
          <p id="title-error" role="alert" className="text-destructive text-sm">
            {fieldErrors.title}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="notes" className="text-sm font-medium">
          Notes
        </label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={values.notes}
          aria-invalid={fieldErrors.notes ? true : undefined}
          aria-describedby={fieldErrors.notes ? "notes-error" : undefined}
          maxLength={NOTES_MAX_LENGTH + 100}
        />
        {fieldErrors.notes ? (
          <p id="notes-error" role="alert" className="text-destructive text-sm">
            {fieldErrors.notes}
          </p>
        ) : null}
      </div>

      {state.status === "error" && state.message ? (
        <p role="alert" className="text-destructive text-sm">
          {state.message}
        </p>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding..." : "Add task"}
        </Button>
        <output className="text-sm">{state.status === "success" ? "Task added" : ""}</output>
      </div>
    </form>
  );
}
