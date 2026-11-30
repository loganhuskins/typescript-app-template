import type { Task } from "./task-store";
import { getTaskStore } from "./task-store";

function statusLabel(task: Task): string {
  switch (task.status) {
    case "open":
      return "Open";
    case "done":
      return "Done";
    default: {
      const unreachable: never = task;
      throw new Error(`Unknown Task: ${String(unreachable)}`);
    }
  }
}

export function TaskList() {
  const result = getTaskStore().list();

  if (!result.ok) {
    return (
      <p role="alert" className="text-destructive text-sm">
        Tasks could not be loaded. Reload the page to try again.
      </p>
    );
  }

  if (result.tasks.length === 0) {
    return (
      <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
        No tasks yet. Add your first task above.
      </p>
    );
  }

  return (
    <ul aria-label="Tasks" className="flex flex-col gap-3">
      {result.tasks.map((task) => (
        <li key={task.id} className="rounded-lg border p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-medium break-words">{task.title}</h3>
            <span className="bg-muted shrink-0 rounded px-2 py-0.5 text-xs">
              {statusLabel(task)}
            </span>
          </div>
          {task.notes ? (
            <p className="text-muted-foreground mt-1 text-sm break-words whitespace-pre-wrap">
              {task.notes}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
