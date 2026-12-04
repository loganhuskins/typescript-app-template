// Builds a fresh export and serves it on this checkout's E2E_PORT. Playwright's `webServer` runs this.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { loadConfigOrExit } from "./load-config.ts";
import { createStaticServer } from "./static-server.ts";

const { e2ePort } = loadConfigOrExit();
const build = spawnSync("pnpm", ["build"], { stdio: "inherit" });
if (build.status !== 0) process.exit(build.status ?? 1);
createStaticServer(resolve("out")).listen(e2ePort);
