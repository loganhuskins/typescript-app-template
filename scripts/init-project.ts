// Sets up a generated App: `pnpm init:project [name] [--profile static|server]
// [--hosting github-pages|static] [--interactive]`. Run once, from the repo root.
// Needs no dependencies; Node runs this TypeScript file directly.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import {
  RENAMED_FILES,
  renameInText,
  SETUP_RECORD_PATH,
  TEMPLATE_NAME,
} from "../src/lib/init-project.ts";
import {
  parseSetupRecord,
  resolveChoices,
  type Flags,
  type SetupRecord,
} from "../src/lib/setup-choices.ts";

function die(message: string): never {
  console.error(message);
  process.exit(1);
}

let flags: Flags;
try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      profile: { type: "string" },
      hosting: { type: "string" },
      interactive: { type: "boolean", default: false },
    },
  });
  if (positionals.length > 1) die(`Expected one App name, got ${positionals.length}.`);
  flags = {
    name: positionals[0],
    profile: values.profile,
    hosting: values.hosting,
    interactive: values.interactive,
  };
} catch (error) {
  die(
    `${error instanceof Error ? error.message : String(error)}\nUsage: pnpm init:project [name] [--profile static|server] [--hosting github-pages|static] [--interactive]`,
  );
}

let record: SetupRecord | null = null;
if (existsSync(SETUP_RECORD_PATH)) {
  record = parseSetupRecord(readFileSync(SETUP_RECORD_PATH, "utf8"));
  if (record === null) die(`${SETUP_RECORD_PATH} is not a valid setup record.`);
}
const isTerminal = process.stdin.isTTY;

let reader: ReturnType<typeof createInterface> | undefined;
let lines: AsyncIterator<string> | undefined;
const QUESTIONS = {
  name: "App name: ",
  profile: "Profile (static or server) [server]: ",
  hosting: "Hosting (github-pages or static): ",
} as const;

let resolution = resolveChoices(flags, isTerminal, record);
while (resolution.kind === "ask") {
  const field = resolution.missing;
  reader ??= createInterface({ input: process.stdin });
  lines ??= reader[Symbol.asyncIterator]();
  process.stdout.write(QUESTIONS[field]);
  const next = await lines.next();
  const answer = (next.done ? "" : next.value).trim();
  flags = { ...flags, [field]: field === "profile" && answer === "" ? "server" : answer };
  resolution = resolveChoices(flags, isTerminal, record);
}
reader?.close();
if (resolution.kind === "error") die(resolution.error);
const { choices, unchanged } = resolution;

if (unchanged) {
  console.log(`Already set up as "${choices.name}" (${choices.profile}): nothing to change.`);
  process.exit(0);
}
if (choices.profile === "static") die("Static setup is not built yet.");

// Read and rename everything before writing anything, so a failure changes no file.
const edits: { path: string; text: string; changes: ReturnType<typeof renameInText>["changes"] }[] =
  [];
for (const path of RENAMED_FILES) {
  if (!existsSync(path)) continue;
  const result = renameInText(readFileSync(path, "utf8"), choices.name);
  if (result.changes.length > 0) edits.push({ path, ...result });
}
const total = edits.reduce((sum, edit) => sum + edit.changes.length, 0);
if (total === 0) {
  die(`Nothing to rename: "${TEMPLATE_NAME}" is not in ${RENAMED_FILES.join(", ")}.`);
}

console.log(`Profile: ${choices.profile}`);
for (const { path, text, changes } of edits) {
  writeFileSync(path, text);
  for (const change of changes) {
    console.log(`${path}:${change.line}\n  - ${change.before.trim()}\n  + ${change.after.trim()}`);
  }
}
mkdirSync(dirname(SETUP_RECORD_PATH), { recursive: true });
writeFileSync(SETUP_RECORD_PATH, `${JSON.stringify(choices, null, 2)}\n`);
console.log(
  `\nRenamed ${total} line(s) to "${choices.name}" and wrote ${SETUP_RECORD_PATH}. Review with git diff, then commit.`,
);
