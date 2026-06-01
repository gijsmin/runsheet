import { ApiError } from "./api-error";

/** Throws INTERNAL_SERVER_ERROR for impossible repository write results. */
export const throwRepoInvariant = (
  repository: string,
  method: string,
  detail: string,
): never => {
  throw new ApiError(
    "INTERNAL_SERVER_ERROR",
    `${repository}.${method}: ${detail}`,
    {
      details: {
        kind: "repo_invariant",
        repository,
        method,
        detail,
      },
    },
  );
};
