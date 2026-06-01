import { describe, expect, it } from "vitest";
import { ApiError } from "./api-error";
import { throwRepoInvariant } from "./invariants";

describe("throwRepoInvariant", () => {
  it("throws an INTERNAL_SERVER_ERROR with repository context", () => {
    expect(() =>
      throwRepoInvariant("workspaces", "create", "insert returned no rows"),
    ).toThrow(ApiError);

    try {
      throwRepoInvariant("workspaces", "create", "insert returned no rows");
    } catch (err) {
      expect(err).toMatchObject({
        code: "INTERNAL_SERVER_ERROR",
        message: "workspaces.create: insert returned no rows",
        details: {
          kind: "repo_invariant",
          repository: "workspaces",
          method: "create",
          detail: "insert returned no rows",
        },
      });
    }
  });
});
