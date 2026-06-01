import { describe, expect, it } from "vitest";
import { resolveWithPrefix } from "./resolve-prefix";

describe("resolveWithPrefix", () => {
  it("returns unprefixed values when no prefix is given", () => {
    const source = { FOO: "a", BAR: "b" };
    expect(resolveWithPrefix(source, ["FOO", "BAR"])).toEqual({
      FOO: "a",
      BAR: "b",
    });
  });

  it("prefers the prefixed value when it is non-empty", () => {
    const source = { LOG_LEVEL: "info", WORKER_LOG_LEVEL: "debug" };
    expect(resolveWithPrefix(source, ["LOG_LEVEL"], "WORKER_")).toEqual({
      LOG_LEVEL: "debug",
    });
  });

  it("falls back to the base value when the prefixed var is unset or empty", () => {
    const source = { LOG_LEVEL: "info", WORKER_LOG_LEVEL: "" };
    expect(resolveWithPrefix(source, ["LOG_LEVEL"], "WORKER_")).toEqual({
      LOG_LEVEL: "info",
    });
    expect(
      resolveWithPrefix({ LOG_LEVEL: "info" }, ["LOG_LEVEL"], "WORKER_"),
    ).toEqual({ LOG_LEVEL: "info" });
  });

  it("only resolves declared keys, so literal prefixed names resolve to themselves", () => {
    // A worker key literally named WORKER_HEALTH_ENABLED under prefix WORKER_:
    // the resolver looks up WORKER_WORKER_HEALTH_ENABLED (absent) then falls
    // back to the literal key — no collision with the override mechanism.
    const source = { WORKER_HEALTH_ENABLED: "true" };
    expect(
      resolveWithPrefix(source, ["WORKER_HEALTH_ENABLED"], "WORKER_"),
    ).toEqual({ WORKER_HEALTH_ENABLED: "true" });
  });

  it("yields undefined for keys absent from the source", () => {
    expect(resolveWithPrefix({}, ["MISSING"], "WORKER_")).toEqual({
      MISSING: undefined,
    });
  });
});
