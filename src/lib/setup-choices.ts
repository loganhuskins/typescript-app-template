import { parseAppName } from "./init-project.ts";

const PROFILES = ["static", "server"] as const;
const HOSTINGS = ["github-pages", "static"] as const;

type Profile = (typeof PROFILES)[number];
type Hosting = (typeof HOSTINGS)[number];

/** The settled choices. `hosting` is null for a Server App, which has none. */
type Choices = { name: string; profile: Profile; hosting: Hosting | null };

/** What setup committed to the repository: the choices it made. */
export type SetupRecord = Choices;

/** The flags as typed; values are unchecked strings. */
export type Flags = {
  name?: string | undefined;
  profile?: string | undefined;
  hosting?: string | undefined;
  interactive: boolean;
};

type Resolution =
  | { kind: "settled"; choices: Choices; unchanged: boolean }
  | { kind: "ask"; missing: "name" | "profile" | "hosting" }
  | { kind: "error"; error: string };

const EXAMPLE = "pnpm init:project my-app --profile static --hosting github-pages";

const isProfile = (value: string): value is Profile => PROFILES.some((p) => p === value);
const isHosting = (value: string): value is Hosting => HOSTINGS.some((h) => h === value);

/** Reads the setup record file's text; null when it is not a valid record. */
export function parseSetupRecord(text: string): SetupRecord | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const name: unknown = Reflect.get(value, "name");
  const profile: unknown = Reflect.get(value, "profile");
  const hosting: unknown = Reflect.get(value, "hosting");
  if (typeof name !== "string" || typeof profile !== "string" || !isProfile(profile)) return null;
  if (hosting === null) return { name, profile, hosting: null };
  if (typeof hosting === "string" && isHosting(hosting)) return { name, profile, hosting };
  return null;
}

const fail = (error: string): Resolution => ({ kind: "error", error });
const describe = (c: Choices) =>
  `name "${c.name}", profile ${c.profile}, hosting ${c.hosting ?? "none"}`;
const HOSTING_ON_SERVER =
  "--hosting only applies to --profile static; a Server App has no hosting choice.";

type Checked = { name?: string; profile?: Profile; hosting?: Hosting };

/** Checks each flag value on its own, and the hosting flag against a Server Profile. */
function checkFlags(flags: Flags): { error: string } | Checked {
  const { name, profile, hosting } = flags;
  const checked: Checked = {};
  if (name !== undefined) {
    const parsed = parseAppName(name);
    if (!parsed.ok) return { error: parsed.error };
    checked.name = parsed.name;
  }
  if (profile !== undefined) {
    if (!isProfile(profile))
      return { error: `Invalid Profile "${profile}": use ${PROFILES.join(" or ")}.` };
    checked.profile = profile;
  }
  if (hosting !== undefined) {
    if (!isHosting(hosting))
      return { error: `Invalid hosting "${hosting}": use ${HOSTINGS.join(" or ")}.` };
    if (checked.profile === "server") return { error: HOSTING_ON_SERVER };
    checked.hosting = hosting;
  }
  return checked;
}

/** The choices the flags settle, or the first thing still missing. */
function settle(checked: Checked, ask: boolean): Resolution | Choices {
  if (checked.name === undefined) {
    if (ask) return { kind: "ask", missing: "name" };
    return fail(
      `Usage: pnpm init:project <name> [--profile static|server] [--hosting github-pages|static]\nMissing the App name. Example: ${EXAMPLE}`,
    );
  }
  if (checked.profile === undefined && ask) return { kind: "ask", missing: "profile" };
  const profile = checked.profile ?? "server";
  if (profile === "server") {
    if (checked.hosting !== undefined) return fail(HOSTING_ON_SERVER);
    return { name: checked.name, profile, hosting: null };
  }
  if (checked.hosting === undefined) {
    if (ask) return { kind: "ask", missing: "hosting" };
    return fail(
      `A Static App needs --hosting github-pages or --hosting static. Example: ${EXAMPLE}`,
    );
  }
  return { name: checked.name, profile, hosting: checked.hosting };
}

/**
 * Turns the flags, the terminal state and the stored setup record into settled choices, the next
 * question to ask, or an error. Pure: the caller asks the question and calls again.
 */
export function resolveChoices(
  flags: Flags,
  isTerminal: boolean,
  record: SetupRecord | null,
): Resolution {
  const checked = checkFlags(flags);
  if ("error" in checked) return fail(checked.error);
  const settled = settle(checked, flags.interactive || isTerminal);
  if ("kind" in settled) return settled;
  if (record === null) return { kind: "settled", choices: settled, unchanged: false };
  if (
    record.name === settled.name &&
    record.profile === settled.profile &&
    record.hosting === settled.hosting
  ) {
    return { kind: "settled", choices: settled, unchanged: true };
  }
  return fail(
    `This App is already set up (${describe(record)}) and setup never converts it; you asked for ${describe(settled)}.`,
  );
}
