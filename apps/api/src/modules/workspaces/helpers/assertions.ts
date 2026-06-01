import type { Workspace } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

export type ActiveWorkspace = Workspace & { deactivatedAt: null };

/** Throws NOT_FOUND when a client-requested resource is missing. */
export function assertFound<T>(
  value: T | null | undefined,
  message: string,
): asserts value is NonNullable<T> {
  if (value === null || value === undefined) {
    throw new ApiError("NOT_FOUND", message);
  }
}

/** Throws INTERNAL_SERVER_ERROR when seeded/system data is unexpectedly absent. */
export function assertInvariant<T>(
  value: T | null | undefined,
  message: string,
): asserts value is NonNullable<T> {
  if (value === null || value === undefined) {
    throw new ApiError("INTERNAL_SERVER_ERROR", message);
  }
}

/** Throws NOT_FOUND when a workspace is missing or deactivated. */
export function assertWorkspaceActive(
  workspace: Workspace | null | undefined,
  message = "Workspace not found",
): asserts workspace is ActiveWorkspace {
  assertFound(workspace, message);
  if (workspace.deactivatedAt !== null) {
    throw new ApiError("NOT_FOUND", message);
  }
}
