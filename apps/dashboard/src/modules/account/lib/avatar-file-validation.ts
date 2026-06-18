/**
 * Pure client-side avatar file validators. Backend re-validates via
 * magic-byte detection + the configured file size ceiling.
 */

const ALLOWED_AVATAR_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const ALLOWED_AVATAR_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);

/** Max bytes accepted client-side; unified with the backend FILE_MAX_BYTES (5 MB). */
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

/** True when the file's MIME type is in the allow-list. */
export const isAllowedAvatarMimeType = (file: File): boolean =>
  ALLOWED_AVATAR_MIME_TYPES.has(file.type);

/** True when the file extension matches an allowed avatar image type. */
const isAllowedAvatarExtension = (file: File): boolean => {
  const extension = file.name.toLowerCase().split(".").pop();
  return extension ? ALLOWED_AVATAR_EXTENSIONS.has(extension) : false;
};

/** True when both the MIME type and extension are allowed. */
export const isAllowedAvatarFile = (file: File): boolean =>
  isAllowedAvatarMimeType(file) && isAllowedAvatarExtension(file);

/** True when the file's size is within `max` bytes. */
export const isWithinAvatarSize = (
  file: File,
  max = AVATAR_MAX_BYTES,
): boolean => file.size <= max;
