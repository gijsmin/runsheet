import type { FileKind as GraphQLFileKind } from "@generated/resolvers";
import type { FileKind } from "@runsheet/database";
import { z } from "@runsheet/validation";

const imageFileMimeTypes = ["image/png", "image/jpeg", "image/webp"] as const;

const templateDocumentMimeTypes = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
  "text/calendar",
] as const;

const allowedFileMimeTypes = [
  ...imageFileMimeTypes,
  ...templateDocumentMimeTypes,
] as const;

export type AllowedFileMimeType = (typeof allowedFileMimeTypes)[number];

const allowedFileMimeTypeSet = new Set<string>(allowedFileMimeTypes);
const imageFileMimeTypeSet = new Set<string>(imageFileMimeTypes);
const templateMediaMimeTypeSet = new Set<string>(allowedFileMimeTypes);

const allowedMimeTypesByKind: Record<FileKind, ReadonlySet<string>> = {
  workspace_logo: imageFileMimeTypeSet,
  event_image: imageFileMimeTypeSet,
  user_avatar: imageFileMimeTypeSet,
  template_media: templateMediaMimeTypeSet,
};

/**
 * Maps a validated MIME type to the file extension used in the (public) object
 * key. Derived only from the trusted, magic-byte-verified MIME — never from the
 * user-supplied file name. The exhaustive `Record` fails to compile if a MIME
 * type is added to `allowedFileMimeTypes` without an extension.
 */
const fileExtensionByMimeType: Record<AllowedFileMimeType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "pptx",
  "application/vnd.oasis.opendocument.text": "odt",
  "application/vnd.oasis.opendocument.spreadsheet": "ods",
  "application/vnd.oasis.opendocument.presentation": "odp",
  "text/calendar": "ics",
};

export const fileExtensionForMimeType = (mime: AllowedFileMimeType): string =>
  fileExtensionByMimeType[mime];

const allowedFileNameExtensionsByMimeType: Record<
  AllowedFileMimeType,
  readonly string[]
> = {
  "image/png": ["png"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/webp": ["webp"],
  "application/pdf": ["pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    "docx",
  ],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [
    "pptx",
  ],
  "application/vnd.oasis.opendocument.text": ["odt"],
  "application/vnd.oasis.opendocument.spreadsheet": ["ods"],
  "application/vnd.oasis.opendocument.presentation": ["odp"],
  "text/calendar": ["ics"],
};

export type NormalizedCreateFileUploadInput = {
  kind: FileKind;
  workspaceId: string | null;
  eventId: string | null;
  name: string;
  contentType: AllowedFileMimeType;
  sizeBytes: number;
};

export const toDbFileKind = (kind: GraphQLFileKind): FileKind => {
  switch (kind) {
    case "WORKSPACE_LOGO":
      return "workspace_logo";
    case "EVENT_IMAGE":
      return "event_image";
    case "USER_AVATAR":
      return "user_avatar";
    case "TEMPLATE_MEDIA":
      return "template_media";
  }
};

export const isAllowedFileMimeType = (
  value: string | undefined,
): value is AllowedFileMimeType =>
  value !== undefined && allowedFileMimeTypeSet.has(value);

export const isAllowedFileMimeTypeForKind = (
  kind: FileKind,
  value: string | undefined,
): value is AllowedFileMimeType =>
  isAllowedFileMimeType(value) && allowedMimeTypesByKind[kind].has(value);

export const createFileUploadInputSchema = (maxBytes: number) =>
  z
    .object({
      kind: z.enum([
        "WORKSPACE_LOGO",
        "EVENT_IMAGE",
        "USER_AVATAR",
        "TEMPLATE_MEDIA",
      ]),
      workspaceId: z.string().min(1).nullable().optional(),
      eventId: z.string().min(1).nullable().optional(),
      name: z.string(),
      contentType: z.string(),
      sizeBytes: z.number().int().positive().max(maxBytes),
    })
    .superRefine((value, ctx) => {
      const dbKind = toDbFileKind(value.kind);
      if (!isAllowedFileMimeTypeForKind(dbKind, value.contentType)) {
        ctx.addIssue({
          code: "custom",
          path: ["contentType"],
          message: "Unsupported file content type",
        });
      }

      const normalizedName = normalizeFileName(value.name);
      if (!normalizedName) {
        ctx.addIssue({
          code: "custom",
          path: ["name"],
          message: "File name is required",
        });
      } else if (normalizedName.length > 255) {
        ctx.addIssue({
          code: "too_big",
          path: ["name"],
          maximum: 255,
          inclusive: true,
          origin: "string",
          input: value.name,
          message: "File name must be 255 characters or fewer",
        });
      } else {
        const extension = fileExtensionFromName(normalizedName);
        if (!extension) {
          ctx.addIssue({
            code: "custom",
            path: ["name"],
            message: "File name must include a supported extension",
          });
        } else if (
          isAllowedFileMimeType(value.contentType) &&
          !allowedFileNameExtensionsByMimeType[value.contentType].includes(
            extension,
          )
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["name"],
            message: "File extension does not match content type",
          });
        }
      }

      const workspaceId = value.workspaceId ?? null;
      const eventId = value.eventId ?? null;
      if (value.kind === "WORKSPACE_LOGO") {
        if (!workspaceId) {
          ctx.addIssue({
            code: "custom",
            path: ["workspaceId"],
            message: "workspaceId is required",
          });
        }
        if (eventId) {
          ctx.addIssue({
            code: "custom",
            path: ["eventId"],
            message: "eventId is not allowed",
          });
        }
      }

      if (value.kind === "EVENT_IMAGE" || value.kind === "TEMPLATE_MEDIA") {
        if (!eventId) {
          ctx.addIssue({
            code: "custom",
            path: ["eventId"],
            message: "eventId is required",
          });
        }
        if (workspaceId) {
          ctx.addIssue({
            code: "custom",
            path: ["workspaceId"],
            message: "workspaceId is not allowed",
          });
        }
      }

      if (value.kind === "USER_AVATAR") {
        if (workspaceId) {
          ctx.addIssue({
            code: "custom",
            path: ["workspaceId"],
            message: "workspaceId is not allowed",
          });
        }
        if (eventId) {
          ctx.addIssue({
            code: "custom",
            path: ["eventId"],
            message: "eventId is not allowed",
          });
        }
      }
    })
    .transform(
      (value): NormalizedCreateFileUploadInput => ({
        kind: toDbFileKind(value.kind),
        workspaceId: value.workspaceId ?? null,
        eventId: value.eventId ?? null,
        name: normalizeFileName(value.name),
        contentType: value.contentType as AllowedFileMimeType,
        sizeBytes: value.sizeBytes,
      }),
    );

export const normalizeFileName = (value: string): string => {
  const normalizedSeparators = value.trim().replaceAll("\\", "/");
  return (normalizedSeparators.split("/").pop() ?? "").trim();
};

const fileExtensionFromName = (name: string): string | null => {
  const index = name.lastIndexOf(".");
  if (index <= 0 || index === name.length - 1) return null;
  return name.slice(index + 1).toLowerCase();
};
