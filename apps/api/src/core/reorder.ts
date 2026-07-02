import { ApiError } from "@/core/errors/api-error";

/**
 * Asserts a reorder submission is a permutation of the current active sibling
 * id set. `path` names the offending GraphQL input field in the error.
 */
export const assertExactReorderSet = (
  submittedIds: readonly string[],
  currentIds: readonly string[],
  path: string,
): void => {
  if (new Set(submittedIds).size !== submittedIds.length) {
    throw new ApiError("INVALID_INPUT", "Reorder contains duplicate ids", {
      path: [path],
    });
  }
  if (submittedIds.length !== currentIds.length) {
    throw new ApiError(
      "INVALID_INPUT",
      "Reorder must include every active row",
      { path: [path] },
    );
  }
  const currentSet = new Set(currentIds);
  for (const id of submittedIds) {
    if (!currentSet.has(id)) {
      throw new ApiError("INVALID_INPUT", "Reorder contains an invalid id", {
        path: [path],
      });
    }
  }
};

export const orderedIdsUnchanged = (
  submittedIds: readonly string[],
  currentIds: readonly string[],
): boolean =>
  submittedIds.length === currentIds.length &&
  submittedIds.every((id, index) => id === currentIds[index]);
