# Delegation

Build a spec's tickets with `/implement-spec`, and a single issue with `/implement`. This doc covers only what `/implement-spec` leaves to the repo; where the two disagree, the skill wins.

## Worktrees and branches

Implementers are Agent calls with `isolation: "worktree"`, run in the background. Claude Code puts their worktrees under `.claude/worktrees/` and copies the files listed in `.worktreeinclude`. Each implementer pushes its work to a branch named `<issue>-<slug>`.

## Pushing

Each implementer pushes its branch (`git push -u origin HEAD:<issue>-<slug>`) before reporting done, and the merger pushes the integration branch after every merge. Pushing is the worker's real deliverable: Claude Code sweeps away subagent worktrees, so unpushed work is lost.

## Closing work

This repo closes work through PRs, so always open the draft PR from the integration branch (step 3 of `/implement-spec`). Its body says `Closes #<n>` for the spec and every ticket, so merging it closes them all.
