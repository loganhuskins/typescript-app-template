import { checkDatabase, getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET(): Response {
  try {
    const check = checkDatabase(getDatabase());
    if (check.ok) return Response.json({ status: "ok" });
    return Response.json({ status: "error", error: check.error }, { status: 503 });
  } catch (error) {
    // Opening the database (or reading env) failed: unhealthy, not a crash.
    const message = error instanceof Error ? error.message : String(error);
    return Response.json({ status: "error", error: message }, { status: 503 });
  }
}
