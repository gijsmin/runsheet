/**
 * Pure helpers for the `template_media` `file_id` references embedded in
 * template content. Media is referenced by `fileId` only — never URLs or
 * storage keys. These walk arbitrary (untrusted) JSON defensively so they can
 * run on both the editor output and the persisted column.
 */

const MAX_DEPTH = 50;

const MEDIA_NODE_TYPES: ReadonlySet<string> = new Set([
  "image",
  "file_download",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const walk = (value: unknown, depth: number, out: Set<string>): void => {
  if (depth > MAX_DEPTH) return;
  if (Array.isArray(value)) {
    for (const item of value) walk(item, depth + 1, out);
    return;
  }
  if (!isRecord(value)) return;

  const type = value.type;
  const attrs = value.attrs;
  if (
    type === "event_header" &&
    isRecord(attrs) &&
    isRecord(attrs.bannerImage) &&
    typeof attrs.bannerImage.fileId === "string" &&
    attrs.bannerImage.fileId.length > 0
  ) {
    out.add(attrs.bannerImage.fileId);
  }
  if (
    typeof type === "string" &&
    MEDIA_NODE_TYPES.has(type) &&
    isRecord(attrs) &&
    typeof attrs.fileId === "string" &&
    attrs.fileId.length > 0
  ) {
    out.add(attrs.fileId);
  }

  for (const child of Object.values(value)) walk(child, depth + 1, out);
};

/** Returns the deduplicated `template_media` file ids referenced in content. */
export const extractTemplateMediaFileIds = (content: unknown): string[] => {
  const out = new Set<string>();
  walk(content, 0, out);
  return [...out];
};

export type TemplateMediaDiff = {
  added: string[];
  removed: string[];
};

/** Computes which media file ids were added/removed between two documents. */
export const diffTemplateMedia = (
  prev: unknown,
  next: unknown,
): TemplateMediaDiff => {
  const before = new Set(extractTemplateMediaFileIds(prev));
  const after = new Set(extractTemplateMediaFileIds(next));
  const added = [...after].filter((id) => !before.has(id));
  const removed = [...before].filter((id) => !after.has(id));
  return { added, removed };
};
