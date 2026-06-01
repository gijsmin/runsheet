import { ApiError } from "@/core/errors/api-error";

export const assertExactReorderSet = (
  submittedIds: readonly string[],
  currentIds: readonly string[],
): void => {
  const submittedSet = new Set(submittedIds);
  if (submittedSet.size !== submittedIds.length) {
    throw new ApiError("INVALID_INPUT", "Reorder contains duplicate ids", {
      path: ["ids"],
    });
  }
  if (submittedIds.length !== currentIds.length) {
    throw new ApiError(
      "INVALID_INPUT",
      "Reorder must include every active row",
      {
        path: ["ids"],
      },
    );
  }
  const currentSet = new Set(currentIds);
  for (const id of submittedIds) {
    if (!currentSet.has(id)) {
      throw new ApiError("INVALID_INPUT", "Reorder contains an invalid id", {
        path: ["ids"],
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
