export type StorageKeyInput = {
  /** High-entropy, server-generated UUID — also the public URL's unguessable id. */
  fileId: string;
  /** File extension derived from the validated MIME type (e.g. `png`). */
  extension: string;
};

/**
 * Generates a flat, opaque object key for one approved file slot:
 * `{fileId}.{extension}`. The key is the public URL path, so it deliberately
 * carries no workspace/event/user identity — safety comes from the unguessable
 * UUID and public/private file-kind classification, not path nesting. Both
 * segments use a URL-safe alphabet, so the key needs no URL encoding.
 */
export const createStorageKey = (input: StorageKeyInput): string => {
  assertPresent(input.fileId, "fileId");
  assertPresent(input.extension, "extension");
  return `${input.fileId}.${input.extension}`;
};

function assertPresent(
  value: string | null | undefined,
  label: string,
): asserts value is string {
  if (!value) throw new Error(`${label} is required`);
}
