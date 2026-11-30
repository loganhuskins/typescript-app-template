import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: [
      "node_modules/**",
      ".next/**",
      ".claude/worktrees/**",
      "e2e/**",
      "**/*.integration.test.ts",
    ],
  },
});
