import { describe, expect, it } from "vitest";
import { formatEnvErrors, loadConfig, parseEnv } from "./env";

describe("formatEnvErrors", () => {
  it("lists one bad variable per line under a heading", () => {
    expect(formatEnvErrors(["PORT: bad", "E2E_PORT: bad"])).toBe(
      "Invalid environment:\n  - PORT: bad\n  - E2E_PORT: bad",
    );
  });
});

describe("loadConfig", () => {
  it("needs no variables and falls back to the default ports", () => {
    expect(loadConfig({})).toEqual({ ok: true, config: { port: 3000, e2ePort: 3100 } });
  });

  it("returns the formatted problem instead of throwing for an invalid env", () => {
    const result = loadConfig({ PORT: "x" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Invalid environment:\n  - PORT");
  });
});

describe("parseEnv", () => {
  it("reads provided ports", () => {
    expect(parseEnv({ PORT: "3456", E2E_PORT: "3457" })).toEqual({
      ok: true,
      config: { port: 3456, e2ePort: 3457 },
    });
  });

  it("needs nothing in production either", () => {
    expect(parseEnv({ NODE_ENV: "production" }).ok).toBe(true);
  });

  it.each(["abc", "0", "70000", "3000.5", ""])("rejects PORT=%j and names PORT", (port) => {
    const result = parseEnv({ PORT: port });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join("\n")).toContain("PORT");
  });

  it("reports every bad variable at once", () => {
    const result = parseEnv({ PORT: "x", E2E_PORT: "y" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveLength(2);
  });
});

describe("port defaults", () => {
  it("uses the given defaults when PORT and E2E_PORT are unset", () => {
    const result = parseEnv({}, { port: 3200, e2ePort: 3650 });
    expect(result.ok && [result.config.port, result.config.e2ePort]).toEqual([3200, 3650]);
  });

  it("lets PORT and E2E_PORT override the given defaults", () => {
    const result = parseEnv({ PORT: "4000", E2E_PORT: "4100" }, { port: 3200, e2ePort: 3650 });
    expect(result.ok && [result.config.port, result.config.e2ePort]).toEqual([4000, 4100]);
  });
});
