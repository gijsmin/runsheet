import { ApiError } from "@/core/errors/api-error";
import type { StorageProvider } from "@/core/storage/storage.types";

export const requireConfiguredStorageBucket = (
  storage: StorageProvider,
): string => {
  if (!storage.isConfigured || !storage.bucket) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Object storage is not configured",
    );
  }
  return storage.bucket;
};
