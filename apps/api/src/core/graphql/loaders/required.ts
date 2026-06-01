import { ApiError } from "@/core/errors/api-error";

/** Resolves a DataLoader value or throws an internal error for broken relations. */
export const loadRequired = async <T>(
  promise: Promise<T | null>,
  message: string,
): Promise<T> => {
  const value = await promise;
  if (!value) throw new ApiError("INTERNAL_SERVER_ERROR", message);
  return value;
};
