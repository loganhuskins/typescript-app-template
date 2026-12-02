import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TEMPLATE_NAME } from "./init-project";

// The seam is the CLI: `pnpm init:project <name>` runs this script in the repo root.
// Each test runs it in a scratch directory holding a miniature copy of the Template.
const script = resolve("scripts/init-project.ts");

const files: Record<string, string> = {
  "package.json": `{\n  "name": "${TEMPLATE_NAME}"\n}\n`,
  "README.md": `# ${TEMPLATE_NAME}\n\nBody.\n`,
  "AGENTS.md": `# ${TEMPLATE_NAME}\n\nBody.\n`,
  "deploy/compose.yaml": `image: ${TEMPLATE_NAME}:local\nimage: ${TEMPLATE_NAME}:local\n`,
  "deploy/secrets.op.env": `DATABASE_PATH=op://Apps/${TEMPLATE_NAME}/database-path\n`,
  "src/app/layout.tsx": `title: "${TEMPLATE_NAME}",\n`,
};

let dir = "";
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "init-project-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function run(...args: string[]) {
  const result = spawnSync("node", [script, ...args], { cwd: dir, encoding: "utf8" });
  return { status: result.status, out: result.stdout, err: result.stderr };
}
const read = (path: string) => readFileSync(join(dir, path), "utf8");

describe("init:project", () => {
  it("renames every listed file and leaves no trace of the Template name", () => {
    const result = run("my-app");
    expect(result.status).toBe(0);
    expect(read("package.json")).toContain('"name": "my-app"');
    expect(read("README.md")).toBe("# my-app\n\nBody.\n");
    expect(read("AGENTS.md")).toBe("# my-app\n\nBody.\n");
    expect(read("deploy/compose.yaml")).toBe("image: my-app:local\nimage: my-app:local\n");
    expect(read("deploy/secrets.op.env")).toContain("op://Apps/my-app/database-path");
    expect(read("src/app/layout.tsx")).toBe('title: "my-app",\n');
  });

  it("prints each change with its file and line", () => {
    const result = run("my-app");
    expect(result.out).toContain("deploy/compose.yaml:1");
    expect(result.out).toContain("deploy/compose.yaml:2");
    expect(result.out).toContain("package.json:2");
    expect(result.out).toContain("my-app");
  });

  it.each(["", "My App", "My-App", "-app", "app-", "a--b", "a_b", "a/b", "a".repeat(101)])(
    "rejects the invalid name %j and changes nothing",
    (name) => {
      const result = run(name);
      expect(result.status).toBe(1);
      expect(result.err).toContain("Invalid App name");
      expect(read("README.md")).toBe(files["README.md"]);
    },
  );

  it("fails with usage when no name is given", () => {
    const result = run();
    expect(result.status).toBe(1);
    expect(result.err).toContain("Usage: pnpm init:project <name>");
  });

  it("fails when the Template name is already gone", () => {
    expect(run("my-app").status).toBe(0);
    const again = run("other-app");
    expect(again.status).toBe(1);
    expect(again.err).toContain("Nothing to rename");
  });
});
