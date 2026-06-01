import type { File } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";

export type ExistingFile = File & { deletedAt: null };

/** Throws NOT_FOUND when a file row is missing. */
export function assertFileExists(
  file: File | null | undefined,
): asserts file is File {
  assertFound(file, "File not found");
}

/** Throws FILE_ALREADY_DELETED when a file row has already been product-deleted. */
export function assertFileNotDeleted(file: File): asserts file is ExistingFile {
  if (file.deletedAt !== null) {
    throw new ApiError("FILE_ALREADY_DELETED", "File is already deleted");
  }
}
