import { z } from "zod";

export type Config = {
  databasePath: string;
  port: number;
  e2ePort: number;
};

export type ParseEnvResult = { ok: true; config: Config } | { ok: false; errors: string[] };

const DEV_DATABASE_PATH = "./data/dev.db";

const portSchema = (defaultPort: number) =>
  z.coerce.number().int().min(1).max(65535).default(defaultPort);

const baseShape = {
  PORT: portSchema(3000),
  E2E_PORT: portSchema(3100),
};

const developmentSchema = z.object({
  ...baseShape,
  DATABASE_PATH: z.string().min(1).default(DEV_DATABASE_PATH),
});

const productionSchema = z.object({
  ...baseShape,
  DATABASE_PATH: z.string().min(1),
});

/**
 * Parse an env object into a typed config. Pure: pass `process.env` at the edge.
 * Production (NODE_ENV=production) requires DATABASE_PATH; anything else is development.
 * An empty string counts as invalid, not unset.
 */
export function parseEnv(env: Record<string, string | undefined>): ParseEnvResult {
  const schema = env["NODE_ENV"] === "production" ? productionSchema : developmentSchema;
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "env"}: ${issue.message}`,
      ),
    };
  }
  return {
    ok: true,
    config: {
      databasePath: parsed.data.DATABASE_PATH,
      port: parsed.data.PORT,
      e2ePort: parsed.data.E2E_PORT,
    },
  };
}

let cached: Config | undefined;

/** The validated config for this process. Throws once, at first use, naming every bad variable. */
export function getConfig(): Config {
  if (cached) return cached;
  const result = parseEnv(process.env);
  if (!result.ok) {
    throw new Error(`Invalid environment:\n${result.errors.map((e) => `  - ${e}`).join("\n")}`);
  }
  cached = result.config;
  return cached;
}
