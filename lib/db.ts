import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { getConfig } from "./env.ts";

export type DatabaseConnection = {
  sqlite: Database.Database;
  db: ReturnType<typeof drizzle>;
};

export type DatabaseCheck = { ok: true } | { ok: false; error: string };

const BUSY_TIMEOUT_MS = 5000;

/** Open a SQLite file with the pragmas every connection needs (they are per-connection). */
export function openDatabase(path: string): DatabaseConnection {
  mkdirSync(dirname(path), { recursive: true });
  const sqlite = new Database(path, { timeout: BUSY_TIMEOUT_MS });
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma(`busy_timeout = ${BUSY_TIMEOUT_MS}`);
  return { sqlite, db: drizzle({ client: sqlite }) };
}

/** Run `SELECT 1`; unreachable databases come back as a result, not a throw. */
export function checkDatabase(connection: DatabaseConnection): DatabaseCheck {
  try {
    connection.sqlite.prepare("SELECT 1").get();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

declare global {
  // Kept on globalThis so Next.js dev hot reloads reuse one connection.
  var templateAppDatabase: DatabaseConnection | undefined;
}

/** The one connection for this process, opened from validated env on first use. */
export function getDatabase(): DatabaseConnection {
  return (globalThis.templateAppDatabase ??= openDatabase(getConfig().databasePath));
}
