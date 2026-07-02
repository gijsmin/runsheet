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

const selectCreateWorkspace = (data: MutationData | undefined) =>
  data?.createWorkspace;

describe("unwrapMutationPayload", () => {
  it("returns the selected mutation payload", () => {
    const payload = { id: "wrk_1", slug: "main" };

    expect(
      unwrapMutationPayload(selectCreateWorkspace)(
        operationResult({ data: { createWorkspace: payload } }),
      ),
    ).toEqual(payload);
  });

  it("returns undefined when the selected payload is missing", () => {
    expect(
      unwrapMutationPayload(selectCreateWorkspace)(
        operationResult({ data: { createWorkspace: null } }),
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
      unwrapMutationPayload(selectCreateWorkspace)(operationResult({ error })),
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
      unwrapMutationPayload(selectCreateWorkspace)(operationResult({ error }));
    } catch (err) {
      expect(isAppError(err)).toBe(true);
      if (!isAppError(err)) throw err;
      expect(err.code).toBe("SLUG_TAKEN");
      expect(err.path).toEqual(["slug"]);
    }
  });
});
