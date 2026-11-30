import { defineConfig } from "drizzle-kit";
import { parseEnv } from "./lib/env.ts";

const parsed = parseEnv(process.env);
if (!parsed.ok) {
  throw new Error(`Invalid environment:\n${parsed.errors.join("\n")}`);
}

export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: parsed.config.databasePath },
});
