import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfigError, reportConfigError } from "./errors";

describe("ConfigError", () => {
  it("formats an aggregated, value-free message", () => {
    const error = new ConfigError([
      { key: "DATABASE_URL", message: "must be set in production" },
      { key: "TOKEN_SECRET", message: "must be at least 32 characters" },
    ]);
    expect(error.message).toContain("(2 problems)");
    expect(error.message).toContain(
      "- DATABASE_URL: must be set in production",
    );
    expect(error.message).toContain(
      "- TOKEN_SECRET: must be at least 32 characters",
    );
    expect(error.name).toBe("ConfigError");
  });

  it("uses singular wording for a single problem", () => {
    expect(new ConfigError([{ message: "boom" }]).message).toContain(
      "(1 problem)",
    );
  });
});

describe("reportConfigError", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs once via the supplied logger and exits non-zero for a ConfigError", () => {
    const exit = vi
      .spyOn(process, "exit")
      .mockImplementation(() => undefined as never);
    const logFatal = vi.fn();
    const error = new ConfigError([
      { key: "PORT", message: "must be positive" },
    ]);

    reportConfigError(error, logFatal);

    expect(logFatal).toHaveBeenCalledTimes(1);
    expect(logFatal).toHaveBeenCalledWith(
      { configIssues: error.issues },
      error.message,
    );
    expect(exit).toHaveBeenCalledWith(1);
  });

  it("rethrows non-config errors without exiting", () => {
    const exit = vi
      .spyOn(process, "exit")
      .mockImplementation(() => undefined as never);
    const original = new Error("not a config problem");

    expect(() => reportConfigError(original)).toThrow(original);
    expect(exit).not.toHaveBeenCalled();
  });
});
