#!/usr/bin/env node
// PreToolUse hook on the Agent tool: subagents must use a role agent so the
// model comes from .claude/agents/*.md, not from the parent. See docs/agents/delegation.md.
let raw = "";
for await (const chunk of process.stdin) raw += chunk;
const input = JSON.parse(raw).tool_input ?? {};
const type = input.subagent_type ?? "";
const model = input.model;

const generic = ["", "general-purpose", "claude"];
let reason;
if (generic.includes(type)) {
  reason =
    "Use a role agent so the right model runs: explorer (reading and research, writes notes), " +
    "implementer (one ticket), merger (merge into the integration branch), reviewer (code review). " +
    "Built-in specialists such as Explore, Plan and claude-code-guide, and forks, are also allowed. " +
    "See docs/agents/delegation.md.";
} else if (model && !(type === "implementer" && model === "opus")) {
  reason =
    "Don't override the model: the agent file sets it. The only allowed override is " +
    "model: opus on implementer, for a ticket too hard for Sonnet.";
}

if (reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    }),
  );
}
