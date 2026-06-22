export const fileKindValues = [
  "workspace_logo",
  "event_image",
  "user_avatar",
  "template_media",
] as const;

export type FileKind = (typeof fileKindValues)[number];

export const fileStatusValues = ["pending", "uploaded", "failed"] as const;

export type FileStatus = (typeof fileStatusValues)[number];
