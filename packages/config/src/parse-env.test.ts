import { z } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import { ConfigError } from "./errors";
import { optionalNonEmptyString } from "./fields";
import { parseEnv } from "./parse-env";

const fields = {
  NAME: optionalNonEmptyString,
  COUNT: z.coerce.number().int().optional(),
  SECRET: z.string().min(40).optional(),
};

describe("parseEnv", () => {
  it("parses and coerces declared fields", () => {
    const parsed = parseEnv(fields, { NAME: "ada", COUNT: "7" });
    expect(parsed).toEqual({ NAME: "ada", COUNT: 7 });
  });

  it("applies the prefix override, falling back to the base key", () => {
    const parsed = parseEnv(
      { NAME: optionalNonEmptyString, COUNT: z.coerce.number().optional() },
      { NAME: "base", WORKER_NAME: "override", COUNT: "3" },
      "WORKER_",
    );
    expect(parsed.NAME).toBe("override");
    expect(parsed.COUNT).toBe(3);
  });

  it("throws one ConfigError aggregating every bad field", () => {
    let thrown: unknown;
    try {
      parseEnv(
        { COUNT: z.coerce.number(), SECRET: z.string().min(40) },
        {
          COUNT: "not-a-number",
          SECRET: "short",
        },
      );
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(ConfigError);
    const issue = thrown as ConfigError;
    expect(issue.issues.map((i) => i.key).sort()).toEqual(["COUNT", "SECRET"]);
  });

  it("never leaks the offending value into the error message", () => {
    const secretValue = "super-secret-value-that-is-too-short";
    let thrown: unknown;
    try {
      parseEnv(fields, { SECRET: secretValue });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(ConfigError);
    const error = thrown as ConfigError;
    expect(error.message).not.toContain(secretValue);
    expect(error.issues.some((i) => i.key === "SECRET")).toBe(true);
  });
});
