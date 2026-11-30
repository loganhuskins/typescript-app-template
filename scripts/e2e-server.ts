// Starts the e2e dev server on a fresh, migrated database.
// Playwright's `webServer` runs this; the database is reset each run because e2e data persists.
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { openDatabase } from "../lib/db.ts";
import { parseEnv } from "../lib/env.ts";

const parsed = parseEnv(process.env);
if (!parsed.ok) {
  console.error(`Invalid environment:\n${parsed.errors.join("\n")}`);
  process.exit(1);
}
const { databasePath, e2ePort } = parsed.config;

for (const suffix of ["", "-wal", "-shm"]) {
  rmSync(`${databasePath}${suffix}`, { force: true });
}
const { sqlite, db } = openDatabase(databasePath);
migrate(db, { migrationsFolder: "./drizzle" });
sqlite.close();

const child = spawn("pnpm", ["exec", "next", "dev", "--port", String(e2ePort)], {
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => child.kill(signal));
}
