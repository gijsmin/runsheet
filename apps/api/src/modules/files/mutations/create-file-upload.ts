import { randomUUID } from "node:crypto";
import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { createStorageKey } from "@/core/storage/storage-key";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import {
  requireEventPermission,
  requireEventSettingsWritePermission,
} from "@/modules/events/helpers/permissions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { requireConfiguredStorageBucket } from "../helpers/storage";
import { createFileUploadInputSchema } from "../helpers/validation";
import { toFileParent } from "../mapper";

export const createFileUploadResolver: NonNullable<
  MutationResolvers["createFileUpload"]
> = async (_parent, { input }, ctx) => {
  requireAuth(ctx);
  const bucket = requireConfiguredStorageBucket(ctx.storage);
  const parsed = parseInput(
    createFileUploadInputSchema(ctx.storage.maxBytes),
    input,
  );

  let workspaceId: string | null = null;
  let eventId: string | null = null;
  let userId: string | null = null;

  if (parsed.kind === "workspace_logo") {
    if (!parsed.workspaceId) {
      throw new ApiError("INVALID_INPUT", "workspaceId is required", {
        path: ["workspaceId"],
      });
    }
    workspaceId = parsed.workspaceId;
    await requireWorkspacePermission(ctx, workspaceId, "workspace.update");
  }

  if (parsed.kind === "event_image") {
    if (!parsed.eventId) {
      throw new ApiError("INVALID_INPUT", "eventId is required", {
        path: ["eventId"],
      });
    }
    eventId = parsed.eventId;
    const event = await ctx.repos.events.findById(eventId);
    assertEventExists(event);
    workspaceId = event.workspaceId;
    await requireEventSettingsWritePermission(ctx, {
      workspaceId,
      eventId,
      writePermission: "event.update",
    });
    assertEventEditable(event);
  }

  if (parsed.kind === "template_media") {
    if (!parsed.eventId) {
      throw new ApiError("INVALID_INPUT", "eventId is required", {
        path: ["eventId"],
      });
    }
    eventId = parsed.eventId;
    const event = await ctx.repos.events.findById(eventId);
    assertEventExists(event);
    workspaceId = event.workspaceId;
    await requireEventPermission(ctx, {
      workspaceId,
      eventId,
      requiredKey: "event.templates.manage",
    });
    assertEventEditable(event);
  }

  if (parsed.kind === "user_avatar") {
    userId = ctx.user.id;
  }

  const fileId = randomUUID();
  const storageKey = createStorageKeyForScope({
    kind: parsed.kind,
    fileId,
    workspaceId,
    eventId,
    userId,
  });
  const now = new Date();
  const uploadExpiresAt = new Date(
    now.getTime() + ctx.storage.uploadTtlSeconds * 1000,
  );

  const file = await ctx.repos.files.insertPending({
    id: fileId,
    workspaceId,
    eventId,
    userId,
    kind: parsed.kind,
    storageProvider: ctx.storage.provider,
    bucket,
    storageKey,
    name: parsed.name,
    mimeType: parsed.contentType,
    sizeBytes: parsed.sizeBytes,
    uploadedBy: ctx.user.id,
    uploadExpiresAt,
  });

  let signed: Awaited<ReturnType<typeof ctx.storage.createPresignedPutUrl>>;
  try {
    signed = await ctx.storage.createPresignedPutUrl({
      key: storageKey,
      contentType: parsed.contentType,
      expiresIn: ctx.storage.uploadTtlSeconds,
      metadata: {
        "file-id": file.id,
        kind: file.kind,
        "uploaded-by": ctx.user.id,
      },
    });
  } catch (err) {
    await ctx.repos.files.markFailed(file.id);
    throw err;
  }

  return {
    file: toFileParent(file),
    uploadUrl: signed.url,
    method: signed.method,
    headers: signed.headers,
    expiresAt: signed.expiresAt,
  };
};

const createStorageKeyForScope = (input: {
  kind: "workspace_logo" | "event_image" | "user_avatar" | "template_media";
  fileId: string;
  workspaceId: string | null;
  eventId: string | null;
  userId: string | null;
}): string => {
  if (input.kind === "workspace_logo") {
    return createStorageKey({
      kind: input.kind,
      fileId: input.fileId,
      workspaceId: input.workspaceId,
    });
  }
  if (input.kind === "event_image" || input.kind === "template_media") {
    return createStorageKey({
      kind: input.kind,
      fileId: input.fileId,
      workspaceId: input.workspaceId,
      eventId: input.eventId,
    });
  }
  return createStorageKey({
    kind: input.kind,
    fileId: input.fileId,
    userId: input.userId,
  });
};
