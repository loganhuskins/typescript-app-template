# typescript-app-template

A private GitHub template repository for self-hosted TypeScript web apps. It holds one Next.js App Router application at the root, wired end to end with a database, lint, format, tests and agent instructions, so every App starts from the same verified foundation. See `GLOSSARY.md` for the vocabulary and `docs/adr/` for the decisions.

## Stack

- Node 26, pnpm 12, Next.js 16 (App Router), React 19, TypeScript 7 (strict)
- Tailwind CSS 4 and shadcn/ui
- SQLite through Drizzle ORM and better-sqlite3, Zod 4 for validation
- Vitest and Playwright for tests
- Oxlint (type-aware) and Oxfmt for lint and format, Fallow and ast-grep for analysis

All dependencies are pinned to exact versions.

## Prerequisites

- Node 26.13.1 (see `.nvmrc`)
- pnpm 12.23.0 (the `packageManager` field; enable it with Corepack or install it directly)

## Quick start

```sh
pnpm install --frozen-lockfile
pnpm dev        # http://localhost:3000, needs no .env file
pnpm check      # format check, lint, typecheck, unit tests
```

Run `pnpm check:full` before opening a pull request. Scripts whose implementation lands in a later ticket fail with a message naming that ticket.

Agents and contributors: read `AGENTS.md`.
