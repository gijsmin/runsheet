import { customZodIssue, z } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import { ApiError } from "./api-error";
import { parseInput } from "./validation";

describe("parseInput", () => {
  it("maps custom Zod issues with shared codes to ApiError code and path", () => {
    const schema = z
      .object({
        slug: z.string(),
      })
      .superRefine((_value, ctx) => {
        ctx.addIssue(customZodIssue("SLUG_RESERVED", ["slug"]));
      });

    expect(() => parseInput(schema, { slug: "api" })).toThrow(ApiError);

    try {
      parseInput(schema, { slug: "api" });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      if (!(error instanceof ApiError)) throw error;
      expect(error.code).toBe("SLUG_RESERVED");
      expect(error.path).toEqual(["slug"]);
      expect(error.details?.issues).toBeDefined();
    }
  });

  it("keeps ordinary Zod failures on the requested generic code and path", () => {
    const schema = z.object({ first: z.number().min(1) });

    try {
      parseInput(schema, { first: 0 }, { code: "INVALID_FILTER" });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      if (!(error instanceof ApiError)) throw error;
      expect(error.code).toBe("INVALID_FILTER");
      expect(error.path).toEqual(["first"]);
    }
  });
});
