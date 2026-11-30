import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("joins class names and drops falsy values", () => {
    expect(cn("p-4", false, "text-sm")).toBe("p-4 text-sm");
  });

  it("lets a later Tailwind utility override a conflicting earlier one", () => {
    expect(cn("p-4", "p-2")).toBe("p-2");
  });
});
