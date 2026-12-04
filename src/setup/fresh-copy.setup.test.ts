// The setup suite: each run exports HEAD into a disposable folder outside the repo, runs setup
// there, installs with a frozen lockfile and runs the generated App's own `pnpm check:full`.
// Slow, so it runs through `pnpm test:setup` and its own CI job, never `check` or `check:full`.
// A later Profile adds one entry to RUNS.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { TEMPLATE_NAME } from "../lib/init-project.ts";

type Run = { label: string; name: string; setupArgs: string[]; record: object };

const RUNS: Run[] = [
  {
    label: "Server",
    name: "setup-suite-server",
    setupArgs: ["--profile", "server"],
    record: { name: "setup-suite-server", profile: "server", hosting: null },
  },
];

// Files that keep the Template name on purpose; the CI leftover check excludes the same two.
const KEEPS_OLD_NAME = ["src/lib/init-project.ts", ".github/workflows/ci.yml"];
const SKIPPED_FOLDERS = new Set(["node_modules", ".next", ".next-e2e", "out", "test-results"]);

const repoRoot = process.cwd();
const folders: string[] = [];
afterAll(() => {
  for (const folder of folders) rmSync(folder, { recursive: true, force: true });
});

/** Runs a command and throws with its full output when it fails, so the suite shows why. */
function step(command: string, args: string[], cwd: string): void {
  // The copy runs outside Vitest: drop its variables so the App's own scripts see a normal shell.
  const unset = ["NODE_ENV", "VITEST", "VITEST_POOL_ID", "VITEST_WORKER_ID"].flatMap((key) => [
    "-u",
    key,
  ]);
  const result = spawnSync("env", [...unset, "CI=true", command, ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(
      `\`${command} ${args.join(" ")}\` failed (${result.status ?? result.signal}) in ${cwd}:\n${result.stdout}${result.stderr}`,
    );
  }
}

/** Exports HEAD (committed files only) into a new folder under the system temp folder. */
function exportHead(): string {
  const folder = mkdtempSync(join(tmpdir(), "setup-suite-"));
  folders.push(folder);
  const archive = join(folder, "head.tar");
  step("git", ["archive", "--format=tar", "--output", archive, "HEAD"], repoRoot);
  const app = join(folder, "app");
  step("mkdir", [app], folder);
  step("tar", ["-xf", archive, "-C", app], folder);
  return app;
}

function filesWithOldName(root: string, dir = root): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_FOLDERS.has(entry.name)) found.push(...filesWithOldName(root, path));
    } else if (readFileSync(path, "utf8").includes(TEMPLATE_NAME)) {
      found.push(relative(root, path));
    }
  }
  return found.filter((file) => !KEEPS_OLD_NAME.includes(file));
}

describe("setup on a fresh copy of HEAD", () => {
  it.each(RUNS)("$label: sets up an App whose check:full passes", (run) => {
    const app = exportHead();

    step("node", ["scripts/init-project.ts", run.name, ...run.setupArgs], app);

    expect(JSON.parse(readFileSync(join(app, "config/setup.json"), "utf8"))).toEqual(run.record);
    expect(JSON.parse(readFileSync(join(app, "package.json"), "utf8"))).toMatchObject({
      name: run.name,
    });
    expect(filesWithOldName(app)).toEqual([]);

    step("pnpm", ["install", "--frozen-lockfile"], app);
    step("pnpm", ["check:full"], app);
  });
});
