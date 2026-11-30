// Shared by the scripts: read the validated config from process.env, or print what is wrong and exit.
import { loadConfig } from "../lib/env.ts";

export function loadConfigOrExit() {
  const result = loadConfig(process.env);
  if (!result.ok) {
    console.error(result.error);
    process.exit(1);
  }
  return result.config;
}
