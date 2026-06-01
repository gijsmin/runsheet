import { ApiError } from "@/core/errors/api-error";

export const assertExactItemReorderSet = (
  submittedIds: readonly string[],
  currentIds: readonly string[],
): void => {
  const submittedSet = new Set(submittedIds);
  if (submittedSet.size !== submittedIds.length) {
    throw new ApiError("INVALID_INPUT", "Reorder contains duplicate item ids", {
      path: ["itemIds"],
    });
  }
  if (submittedIds.length !== currentIds.length) {
    throw new ApiError(
      "INVALID_INPUT",
      "Reorder must include every active item",
      {
        path: ["itemIds"],
      },
    );
  }
  const currentSet = new Set(currentIds);
  for (const id of submittedIds) {
    if (!currentSet.has(id)) {
      throw new ApiError("INVALID_INPUT", "Reorder contains an invalid item", {
        path: ["itemIds"],
      });
    }
  }
};

export const orderedItemIdsUnchanged = (
  submittedIds: readonly string[],
  currentIds: readonly string[],
): boolean =>
  submittedIds.length === currentIds.length &&
  submittedIds.every((id, index) => id === currentIds[index]);
