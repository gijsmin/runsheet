import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { maskGraphQLError } from "@/core/errors/graphql-error";

describe("maskGraphQLError", () => {
  it("strips details but keeps path when isDev=false", () => {
    const err = new ApiError("FORBIDDEN", "no", {
      details: { permission: "x" },
      path: ["input", "x"],
    });
    const out = maskGraphQLError(err, "Unexpected error", false);
    expect((out as GraphQLError).extensions).toEqual({
      code: "FORBIDDEN",
      path: ["input", "x"],
    });
  });

  it("includes details/path when isDev=true", () => {
    const err = new ApiError("FORBIDDEN", "no", {
      details: { permission: "x" },
      path: ["input", "x"],
    });
    const out = maskGraphQLError(err, "Unexpected error", true);
    expect((out as GraphQLError).extensions).toEqual({
      code: "FORBIDDEN",
      details: { permission: "x" },
      path: ["input", "x"],
    });
  });

  it("converts ApiError-wrapping GraphQLError to extensions.code", () => {
    const wrapped = new GraphQLError("wrapper", {
      originalError: new ApiError("FORBIDDEN", "no entry"),
    });
    const out = maskGraphQLError(wrapped, "Unexpected error", true);
    expect(out).toBeInstanceOf(GraphQLError);
    expect((out as GraphQLError).message).toBe("no entry");
    expect((out as GraphQLError).extensions).toEqual({ code: "FORBIDDEN" });
  });

  it("converts a thrown ApiError to extensions.code", () => {
    const out = maskGraphQLError(
      new ApiError("CONFLICT", "exists"),
      "Unexpected error",
      false,
    );
    expect((out as GraphQLError).message).toBe("exists");
    expect((out as GraphQLError).extensions).toEqual({ code: "CONFLICT" });
  });

  it("masks INTERNAL_SERVER_ERROR ApiErrors in production", () => {
    const out = maskGraphQLError(
      new ApiError("INTERNAL_SERVER_ERROR", "database unavailable"),
      "Unexpected error",
      false,
    );
    expect((out as GraphQLError).message).toBe("Unexpected error");
    expect((out as GraphQLError).extensions).toEqual({
      code: "INTERNAL_SERVER_ERROR",
    });
  });

  it("passes through bare GraphQLError with no originalError", () => {
    const bare = new GraphQLError("Cannot query field foo");
    const out = maskGraphQLError(bare, "Unexpected error", true);
    expect(out).toBe(bare);
  });

  it("masks unknown thrown values in production", () => {
    const out = maskGraphQLError(new Error("internal"), "real-msg", false);
    expect(out).toBeInstanceOf(GraphQLError);
    expect((out as GraphQLError).message).toBe("Unexpected error");
    expect((out as GraphQLError).extensions).toEqual({
      code: "INTERNAL_SERVER_ERROR",
    });
  });

  it("masks GraphQLError wrapping unknown originalError", () => {
    const wrapped = new GraphQLError("x", {
      originalError: new Error("oops"),
    });
    const out = maskGraphQLError(wrapped, "real-msg", false);
    expect((out as GraphQLError).extensions).toEqual({
      code: "INTERNAL_SERVER_ERROR",
    });
    expect((out as GraphQLError).message).toBe("Unexpected error");
  });
});
