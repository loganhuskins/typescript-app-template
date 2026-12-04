// Run by .github/workflows/release.yml on a push to main. Plans the Release from the version tags
// and the release labels on the PRs merged since the latest tag, then writes `version` and
// `release` to $GITHUB_OUTPUT. Needs a full clone with tags, `gh`, GH_TOKEN and GITHUB_REPOSITORY.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { z } from "zod";
import { latestVersionTag, type MergedPull, planRelease } from "../src/lib/release-version.ts";

const env = z
  .object({
    GITHUB_REPOSITORY: z.string().regex(/^[^/]+\/[^/]+$/),
    GITHUB_OUTPUT: z.string().min(1),
  })
  .parse(process.env);

const PullsSchema = z.array(
  z.object({
    number: z.number(),
    merged_at: z.string().nullable(),
    labels: z.array(z.object({ name: z.string() })),
  }),
);

const run = (command: string, args: string[]) => execFileSync(command, args, { encoding: "utf8" });
const lines = (text: string) => text.split("\n").filter((line) => line !== "");

const tags = lines(run("git", ["tag", "--merged", "HEAD", "--list", "v*"]));
const latest = latestVersionTag(tags);
const range = latest === null ? "HEAD" : `${latest}..HEAD`;
const commits = lines(run("git", ["log", "--first-parent", "--format=%H", range]));

// A merge commit maps to its PR; a commit can also appear in open PRs, so keep merged ones only.
const pulls = new Map<number, MergedPull>();
for (const sha of commits) {
  const found = PullsSchema.parse(
    JSON.parse(run("gh", ["api", `repos/${env.GITHUB_REPOSITORY}/commits/${sha}/pulls`])),
  );
  for (const pull of found) {
    if (pull.merged_at === null) continue;
    pulls.set(pull.number, { number: pull.number, labels: pull.labels.map((label) => label.name) });
  }
}

const plan = planRelease({ tags, pulls: [...pulls.values()] });
const since = latest ?? "the first commit";
switch (plan.state) {
  case "error":
    console.error(`::error::${plan.error}. Leave one release:* label on it, then re-run this job.`);
    process.exit(1);
  case "none":
    console.log(`No release label on the ${pulls.size} PR(s) merged since ${since}.`);
    appendFileSync(env.GITHUB_OUTPUT, "release=false\nversion=\n");
    break;
  case "release":
    console.log(`Releasing ${plan.version} for the ${pulls.size} PR(s) merged since ${since}.`);
    appendFileSync(env.GITHUB_OUTPUT, `release=true\nversion=${plan.version}\n`);
    break;
  default: {
    const unreachable: never = plan;
    throw new Error(`Unhandled plan: ${JSON.stringify(unreachable)}`);
  }
}
