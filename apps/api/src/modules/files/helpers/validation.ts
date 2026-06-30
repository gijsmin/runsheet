import type { FileKind as GraphQLFileKind } from "@generated/resolvers";
import type { FileKind } from "@runsheet/database";
import { z } from "@runsheet/validation";

const allowedFileMimeTypes = ["image/png", "image/jpeg", "image/webp"] as const;

export type AllowedFileMimeType = (typeof allowedFileMimeTypes)[number];

const allowedFileMimeTypeSet = new Set<string>(allowedFileMimeTypes);

/**
 * Maps a validated MIME type to the file extension used in the (public) object
 * key. Derived only from the trusted, magic-byte-verified MIME — never from the
 * user-supplied file name. Kept beside `allowedFileMimeTypes` so the two stay in
 * sync (the exhaustive `Record` fails to compile if a kind is added without one).
 */
const fileExtensionByMimeType: Record<AllowedFileMimeType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export const fileExtensionForMimeType = (mime: AllowedFileMimeType): string =>
  fileExtensionByMimeType[mime];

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
      if (!isAllowedFileMimeType(value.contentType)) {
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
