import { defineConfig, devices } from "@playwright/test";
import { parseEnv } from "./lib/env";

const parsed = parseEnv(process.env);
if (!parsed.ok) {
  throw new Error(`Invalid environment:\n${parsed.errors.join("\n")}`);
}
const { e2ePort } = parsed.config;

// The e2e server has its own port, database and build folder so it can run beside `pnpm dev`.
// Set E2E_BASE_URL to run the same suite against an already running App (e.g. the container).
const externalBaseUrl = process.env["E2E_BASE_URL"];
const baseURL = externalBaseUrl ?? `http://localhost:${e2ePort}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? "github" : "list",
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  ...(externalBaseUrl
    ? {}
    : {
        webServer: {
          command: `pnpm exec next dev --port ${e2ePort}`,
          url: `${baseURL}/api/health`,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            DATABASE_PATH: "./data/e2e.db",
            NEXT_DIST_DIR: ".next-e2e",
            PORT: String(e2ePort),
          },
        },
      }),
});
