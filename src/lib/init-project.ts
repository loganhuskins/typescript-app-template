/** The name the Template ships under. `pnpm init:project` replaces it; CI fails if it is left behind. */
// ast-grep-ignore: glossary-avoided-terms
export const TEMPLATE_NAME = "typescript-app-template";

/** The committed record of the choices setup made, relative to the repository root. */
export const SETUP_RECORD_PATH = "config/setup.json";

/** Files that carry the Template's name, relative to the repository root. */
export const RENAMED_FILES = [
  "package.json",
  "README.md",
  "AGENTS.md",
  "deploy/compose.yaml",
  "deploy/secrets.op.env",
  "src/app/layout.tsx",
] as const;

// Lowercase words joined by single hyphens: valid as an npm package name, a Docker image
// name, and (once lowercased) a GHCR repository.
const VALID_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_NAME_LENGTH = 100;

type AppName = { ok: true; name: string } | { ok: false; error: string };

export function parseAppName(input: string): AppName {
  if (input.length > 0 && input.length <= MAX_NAME_LENGTH && VALID_NAME.test(input)) {
    return { ok: true, name: input };
  }
  return {
    ok: false,
    error: `Invalid App name "${input}": use lowercase letters, digits and single hyphens (for example my-app), at most ${MAX_NAME_LENGTH} characters.`,
  };
}

type Change = { line: number; before: string; after: string };

/** Replaces the Template name in `text` and reports each changed line. */
export function renameInText(text: string, name: string): { text: string; changes: Change[] } {
  const changes: Change[] = [];
  const lines = text.split("\n").map((before, index) => {
    if (!before.includes(TEMPLATE_NAME)) return before;
    const after = before.replaceAll(TEMPLATE_NAME, name);
    changes.push({ line: index + 1, before, after });
    return after;
  });
  return { text: lines.join("\n"), changes };
}
