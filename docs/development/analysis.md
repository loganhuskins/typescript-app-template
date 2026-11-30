# Code analysis: Fallow and ast-grep

Both tools are pinned devDependencies. Evidence: the `research/fallow-ast-grep` branch.

## Fallow

`pnpm fallow` finds unused files, exports, types and dependencies, duplicated code and overly complex functions. It exits non-zero on any error-level finding, and `pnpm check:full` and CI run it. Run it before opening a PR; fix the code rather than adding an ignore.

- Config is `.fallowrc.json`. Every setting departs from Fallow's defaults, so each is a recorded deviation with its reason. None is an ADR: each is a reversible setting, not a decision that shapes the Template.
  - `entry`: `scripts/e2e-server.ts` is started by Playwright through a command string and `scripts/worktree-ports.ts` by the `scripts/worktree-new` shell script; Fallow sees neither. Without the entries it reports both as unused files.
  - `ignorePatterns`: `.claude/**` is agent configuration (hooks, role agents), not App code, and is not part of the build.
  - `ignoreExports`: `components/ui/**` is shadcn/ui output; unused variants and exports are expected, and deleting them makes the next `shadcn add` noisy.
  - `ignoreDependencies`: `lucide-react` is the icon library shadcn components import when they are added; `shadcn` provides `tailwind.css`, imported from CSS, which Fallow does not follow.
  - `health.maxCrap: 0`: turns off the CRAP score. CRAP combines complexity with test coverage, and this repo produces no coverage data (no coverage provider is installed), so without coverage every function is scored as untested and the gate would fail on any non-trivial component. The cyclomatic and cognitive limits still apply. Revisit it only if you add coverage reporting.
- Next.js support depends on `next` being declared in `package.json`. Without it Fallow finds no entry points and reports every route, layout and component as unused. Route files, layouts, `loading`/`error` files, `app/api/health/route.ts`, `"use server"` actions and `"use client"` components need no config.
- Useful commands: `pnpm fallow dead-code --trace <file>:<export>` (who uses this?), `pnpm fallow list --entry-points`, `pnpm fallow dupes`, `pnpm fallow health`.
- The `[WARN] Failed to replace env in config` lines about `.npmrc` tokens come from the machine's npm config, not this repo.

## ast-grep

`pnpm ast-grep` runs the `ast-grep` binary (not the deprecated `sg`). Use it for structural search and codebase-wide rewrites where grep would match text instead of syntax. It is not a CI gate: the Template has no rule that encodes an invariant worth failing on.

Search, here for every `useActionState` call (use `--lang tsx` for TSX):

```sh
pnpm ast-grep run --pattern 'useActionState($$$ARGS)' --lang tsx features
```

Rewrite. Dry run by default, which prints a diff; add `-U` to apply it:

```sh
pnpm ast-grep run --pattern '<label $$$A>$$$K</label>' --rewrite '<Label $$$A>$$$K</Label>' --lang tsx features
```

`$NAME` matches one node and `$$$NAME` matches any number. Review the diff, apply with `-U`, then run `pnpm check`.
