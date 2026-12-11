# Coding standards: this repo

These add to `coding-standards.md`, which holds the standards shared with `typescript-cli-template` (ADR 0008). `/code-review` reviews against both.

## Boundaries

- The boundaries here are form data, Server Action input, request bodies and environment variables. Validate each with Zod, as `coding-standards.md` says.
- One exception: the setup command (`pnpm init:project`: `scripts/init-project.ts` and the `src/lib/` modules it imports) must run with no installed dependencies, so it validates `package.json` and `config/setup.json` by hand with type guards instead of Zod.

## Structure

- Server Components by default; add `"use client"` only where interaction requires it.
- Keep Server Actions thin: parse, call the owning module, revalidate, return a typed result.
