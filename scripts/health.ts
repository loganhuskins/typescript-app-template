// Calls this checkout's health endpoint on the configured PORT; exits non-zero when unhealthy.
// Run through `pnpm health`, which loads .env.local first.
import { parseEnv } from "../lib/env.ts";

const parsed = parseEnv(process.env);
if (!parsed.ok) {
  console.error(`Invalid environment:\n${parsed.errors.join("\n")}`);
  process.exit(1);
}

const url = `http://localhost:${parsed.config.port}/api/health`;
try {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  const body = await response.text();
  console.log(`${response.status} ${body}`);
  process.exit(response.ok ? 0 : 1);
} catch (error) {
  console.error(
    `Could not reach ${url}: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
