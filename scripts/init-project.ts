// Gives a generated App its own name: `pnpm init:project <name>`. Run once, from the repo root.
// Needs no dependencies; Node runs this TypeScript file directly.
import { readFileSync, writeFileSync } from "node:fs";
import {
  parseProjectName,
  RENAMED_FILES,
  renameInText,
  TEMPLATE_NAME,
} from "../lib/init-project.ts";

const input = process.argv[2];
if (input === undefined) {
  console.error("Usage: pnpm init:project <name>");
  process.exit(1);
}

const parsed = parseProjectName(input);
if (!parsed.ok) {
  console.error(parsed.error);
  process.exit(1);
}

let total = 0;
for (const path of RENAMED_FILES) {
  const result = renameInText(readFileSync(path, "utf8"), parsed.name);
  if (result.changes.length === 0) continue;
  writeFileSync(path, result.text);
  for (const change of result.changes) {
    total += 1;
    console.log(`${path}:${change.line}\n  - ${change.before.trim()}\n  + ${change.after.trim()}`);
  }
}

if (total === 0) {
  console.error(`Nothing to rename: "${TEMPLATE_NAME}" is not in ${RENAMED_FILES.join(", ")}.`);
  process.exit(1);
}
console.log(`\nRenamed ${total} line(s) to "${parsed.name}". Review with git diff, then commit.`);
