// Starts `next dev` on this checkout's PORT (from .env.local or the default).
// Run through `pnpm dev`, which loads .env.local first.
import { spawn } from "node:child_process";
import { parseEnv } from "../lib/env.ts";

const parsed = parseEnv(process.env);
if (!parsed.ok) {
  console.error(`Invalid environment:\n${parsed.errors.join("\n")}`);
  process.exit(1);
}

const child = spawn("pnpm", ["exec", "next", "dev", "--port", String(parsed.config.port)], {
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => child.kill(signal));
}
