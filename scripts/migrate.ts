// Applies committed migrations from ./drizzle to DATABASE_PATH. Never runs implicitly.
// Run through `pnpm db:migrate`, which loads .env.local first.
import { existsSync } from "node:fs";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { openDatabase } from "../lib/db.ts";
import { parseEnv } from "../lib/env.ts";

const parsed = parseEnv(process.env);
if (!parsed.ok) {
  console.error(`Invalid environment:\n${parsed.errors.join("\n")}`);
  process.exit(1);
}

const migrationsFolder = "./drizzle";
if (!existsSync(migrationsFolder)) {
  console.log("No migrations to apply (./drizzle does not exist yet).");
  process.exit(0);
}

const { sqlite, db } = openDatabase(parsed.config.databasePath);
migrate(db, { migrationsFolder });
sqlite.close();
console.log(`Migrations applied to ${parsed.config.databasePath}`);
