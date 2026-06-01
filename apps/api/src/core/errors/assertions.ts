import { ApiError } from "./api-error";

/** Throws NOT_FOUND when a client-requested resource is missing. */
export function assertFound<T>(
  value: T | null | undefined,
  message: string,
): asserts value is NonNullable<T> {
  if (value === null || value === undefined) {
    throw new ApiError("NOT_FOUND", message);
  }
}

/** Throws NOT_FOUND when a required entity lookup returns no value. */
export function assertExists<T>(
  value: T | null | undefined,
  entity: string,
): asserts value is NonNullable<T> {
  assertFound(value, `${entity} not found`);
}

/** Throws NOT_FOUND when a required row is missing or soft-deleted. */
export function assertNonDeleted<T extends { deletedAt: Date | null }>(
  value: T | null | undefined,
  message: string,
): asserts value is NonNullable<T> & { deletedAt: null } {
  assertFound(value, message);
  if (value.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", message);
  }
}
