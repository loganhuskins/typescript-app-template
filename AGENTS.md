## Agent skills

### Issue tracker

Issues are tracked in this repo's GitHub Issues (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Worktrees

Feature work happens in a git worktree, one issue per worktree, so the main checkout stays on a clean `main`.

- **Create**: `scripts/worktree-new <issue> <slug>` makes `.claude/worktrees/<issue>-<slug>` on branch `<issue>-<slug>` from `origin/main`, copies the gitignored files listed in `.worktreeinclude`, and installs dependencies. Claude Code's `claude -w` and worktree subagents use the same `.claude/worktrees/` folder.
- **Finish**: push the branch and open a PR whose body says `Closes #<issue>`.
- **Clean up** after merge: `git worktree remove .claude/worktrees/<name>`, then delete the branch.
- **Orchestrating** a spec's tickets in parallel: run `/implement-spec`, with the repo specifics in `docs/agents/delegation.md`.
