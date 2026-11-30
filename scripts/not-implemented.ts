// Placeholder for package scripts whose implementation lands in a later ticket.
// Fails loudly so `pnpm check:full` never passes silently without the real step.
const [script, ticket] = process.argv.slice(2);
console.error(
  `"pnpm ${script ?? "?"}" is not implemented yet: it arrives with ticket #${ticket ?? "?"}.`,
);
process.exit(1);
