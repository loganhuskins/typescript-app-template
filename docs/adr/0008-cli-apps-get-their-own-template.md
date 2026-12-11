# CLI apps get their own template, kept in step by copying shared files

A command-line app does not become a third Profile. It starts from a separate repository, `typescript-cli-template`, which is itself one working CLI app. ADR 0007 makes a Profile a subtraction from the working Server App. A CLI app keeps almost none of that App at runtime: setup would remove Next.js, React, Tailwind, shadcn/ui, Playwright and Docker, then add an entry point, a `bin`, a build and a way to distribute it. That is a replacement, and the CLI shape would exist only as an overlay under `src/setup/`, never as the thing that is built and tested directly.

The two templates share tooling rather than code: the format and lint configs, the TypeScript base config, the Node and pnpm pins, the agent definitions and hooks, the agent docs, the worktree scripts and the analysis config. This Template is the source of truth for those files. The CLI template lists the shared paths in a manifest, copies them from this Template at a recorded commit, and has a scheduled CI job that fails when a copy differs from this Template's `main`. The same job compares the pinned versions of the dependencies both templates use.

We chose copying over a published config package because a package covers only lint and TypeScript config, not agents, hooks, scripts or docs, and it would give every generated App a lasting dependency on a package outside its own repository, against ADR 0005. We chose it over a fork that merges `main` because every web-only change here would become a merge conflict there.

## Consequences

- A shared file in this Template must hold nothing specific to web apps. Where a file mixes the two, it is split into a shared base and a file of this Template's own that extends it.
- The CLI template never edits a shared file directly; a change is made here and copied across.
- Files that are only partly shared (`README.md`, `AGENTS.md`, `package.json`, the CI workflow) are not copied. They are kept in step by hand. So are the mixed files whose tool has no way to extend a base: the format config, `.gitignore` and the Fallow config. `AGENTS.md` ("Shared paths") lists what is copied and what is not.
- Apps generated from either template still do not sync after generation (ADR 0005). The copying is between the two templates only.
