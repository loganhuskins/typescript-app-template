import { z } from "zod";

const portSchema = (defaultPort: number) =>
  z.coerce.number().int().min(1).max(65535).default(defaultPort);

type PortDefaults = { port: number; e2ePort: number };

/** The ports used when `PORT` / `E2E_PORT` are unset. The Integration checkout keeps these. */
export const DEFAULT_PORTS: PortDefaults = { port: 3000, e2ePort: 3100 };

const configSchema = (defaults: PortDefaults) =>
  z
    .object({ PORT: portSchema(defaults.port), E2E_PORT: portSchema(defaults.e2ePort) })
    .transform((env) => ({ port: env.PORT, e2ePort: env.E2E_PORT }));

/** The validated settings, derived from the schema so the two cannot drift. */
type Config = z.output<ReturnType<typeof configSchema>>;

type ParseEnvResult = { ok: true; config: Config } | { ok: false; errors: string[] };

/**
 * Parse an env object into a typed config. Pure: pass `process.env` at the edge. Only the dev
 * and e2e ports are read; a Static App needs nothing else. An empty string counts as invalid,
 * not unset. `portDefaults` replaces 3000/3100 when the ports are unset (see
 * `src/lib/checkout-ports.ts`).
 */
export function parseEnv(
  env: Record<string, string | undefined>,
  portDefaults: PortDefaults = DEFAULT_PORTS,
): ParseEnvResult {
  const parsed = configSchema(portDefaults).safeParse(env);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "env"}: ${issue.message}`,
      ),
    };
  }
  return { ok: true, config: parsed.data };
}

/** The message that names every bad variable, one per line. */
export function formatEnvErrors(errors: string[]): string {
  return `Invalid environment:\n${errors.map((error) => `  - ${error}`).join("\n")}`;
}

type LoadConfigResult = { ok: true; config: Config } | { ok: false; error: string };

/** Parse an env object and report a bad one as a formatted message, not a throw. */
export function loadConfig(
  env: Record<string, string | undefined>,
  portDefaults: PortDefaults = DEFAULT_PORTS,
): LoadConfigResult {
  const result = parseEnv(env, portDefaults);
  return result.ok ? result : { ok: false, error: formatEnvErrors(result.errors) };
}
