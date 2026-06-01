import { CombinedError, type OperationResult } from "urql";
import { describe, expect, it } from "vitest";
import { AppError, isAppError } from "@/lib/app-error";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type MutationData = {
  createWorkspace?: { id: string; slug: string } | null;
};

type MutationVariables = {
  input: { name: string };
};

const operationResult = ({
  data,
  error,
}: {
  data?: MutationData;
  error?: CombinedError;
}): OperationResult<MutationData, MutationVariables> =>
  ({
    data,
    error,
    stale: false,
    hasNext: false,
  }) as OperationResult<MutationData, MutationVariables>;

describe("unwrapMutationPayload", () => {
  it("returns the selected mutation payload", () => {
    const payload = { id: "wrk_1", slug: "main" };

    expect(
      unwrapMutationPayload(
        operationResult({ data: { createWorkspace: payload } }),
        (data) => data?.createWorkspace,
      ),
    ).toEqual(payload);
  });

  it("returns an operation-result unwrapping callback for promise chains", async () => {
    const payload = { id: "wrk_1", slug: "main" };

    await expect(
      Promise.resolve(
        operationResult({ data: { createWorkspace: payload } }),
      ).then(unwrapMutationPayload((data) => data?.createWorkspace)),
    ).resolves.toEqual(payload);
  });

  it("returns undefined when the selected payload is missing", () => {
    expect(
      unwrapMutationPayload(
        operationResult({ data: { createWorkspace: null } }),
        (data) => data?.createWorkspace,
      ),
    ).toBeUndefined();
  });

  it("throws an AppError when the result contains GraphQL errors", () => {
    const error = new CombinedError({
      graphQLErrors: [
        {
          message: "Slug is taken",
          extensions: { code: "SLUG_TAKEN" },
        },
      ],
    });

    expect(() =>
      unwrapMutationPayload(
        operationResult({ error }),
        (data) => data?.createWorkspace,
      ),
    ).toThrow(AppError);
  });

  it("preserves form paths from the GraphQL error extensions", () => {
    const error = new CombinedError({
      graphQLErrors: [
        {
          message: "Invalid input",
          extensions: {
            code: "SLUG_TAKEN",
            path: ["slug"],
          },
        },
      ],
    });

    try {
      unwrapMutationPayload(
        operationResult({ error }),
        (data) => data?.createWorkspace,
      );
    } catch (err) {
      expect(isAppError(err)).toBe(true);
      if (!isAppError(err)) throw err;
      expect(err.code).toBe("SLUG_TAKEN");
      expect(err.path).toEqual(["slug"]);
    }
  });
});

describe("isAppError", () => {
  it("identifies typed application errors", () => {
    expect(
      isAppError(new AppError({ code: "UNKNOWN", message: "Something broke" })),
    ).toBe(true);
    expect(isAppError(new Error("Plain error"))).toBe(false);
  });
});
