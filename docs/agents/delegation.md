# Delegation: parallel worktree agents

The **orchestrator** runs from the main checkout and coordinates; **workers** write the code, one issue each, each in its own worktree.

## 1. Pick the frontier

List open issues labelled `ready-for-agent` with no open blocker and no assignee (see `docs/agents/issue-tracker.md` for the queries). Drop any whose scope overlaps another picked issue's files: sequence those with a blocking link instead of running them side by side.

Done when you hold a list of independent issue numbers.

## 2. Dispatch

For each issue, claim it (`gh issue edit <n> --add-assignee @me`), then start one worker:

- **Claude Code**: an Agent call with `isolation: "worktree"`, run in the background, all workers sent in one message.
- **Codex or any other tool**: create the worktree with `scripts/worktree-new <n> <slug>` and start a separate agent session in that path.

Give each worker this brief, filled in:

> Implement issue #<n>. Read it with `gh issue view <n> --comments`. You are in your own worktree; stay inside it. Install dependencies if `node_modules` is missing. Run the repo's lint, typecheck and tests until green. Commit, push with `git push -u origin HEAD:<n>-<slug>`, and open a PR whose body says `Closes #<n>`. Report the PR URL, or the reason you stopped.

Pushing is the worker's real deliverable: Claude Code sweeps away subagent worktrees, so unpushed work is lost.

## 3. Collect

Done when every dispatched issue has a PR URL or a reported blocker. For each blocker, comment on the issue, unassign it, and relabel it `needs-info` or `ready-for-human`. Report the PR list to the user.
