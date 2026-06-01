import type { File, Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

export const recordFileUploaded = async (
  repos: Repositories,
  args: {
    file: File & { workspaceId: string };
    actorUserId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.file.workspaceId,
    eventId: args.file.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "file.uploaded",
    summary: args.file.name,
    targetType: "file",
    targetId: args.file.id,
    metadata: {
      file_id: args.file.id,
      kind: args.file.kind,
      mime_type: args.file.mimeType,
      size_bytes: args.file.sizeBytes,
      name: args.file.name,
    },
  });
};

export const recordFileLinked = async (
  repos: Repositories,
  args: {
    file: File & { workspaceId: string };
    actorUserId: string;
    targetType: "workspace" | "event";
    targetId: string;
    previousFileId?: string | null;
  },
): Promise<void> => {
  const replaced =
    !!args.previousFileId && args.previousFileId !== args.file.id;
  await recordActivity(repos, {
    workspaceId: args.file.workspaceId,
    eventId: args.file.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: replaced ? "file.replaced" : "file.linked",
    summary: args.file.name,
    targetType: "file",
    targetId: args.file.id,
    metadata: {
      file_id: args.file.id,
      ...(replaced ? { previous_file_id: args.previousFileId } : {}),
      target_type: args.targetType,
      target_id: args.targetId,
    },
  });
};

export const recordFileUnlinked = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId?: string | null;
    actorUserId: string;
    previousFileId: string;
    targetType: "workspace" | "event";
    targetId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId ?? null,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "file.unlinked",
    targetType: "file",
    targetId: args.previousFileId,
    metadata: {
      previous_file_id: args.previousFileId,
      target_type: args.targetType,
      target_id: args.targetId,
    },
  });
};

export const recordFileDeleted = async (
  repos: Repositories,
  args: {
    file: File & { workspaceId: string };
    actorUserId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.file.workspaceId,
    eventId: args.file.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "file.deleted",
    summary: args.file.name,
    targetType: "file",
    targetId: args.file.id,
    metadata: {
      file_id: args.file.id,
      kind: args.file.kind,
      status: args.file.status,
    },
  });
};

export const recordEventImageChanged = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    actorUserId: string;
    type: "event.image_added" | "event.image_changed" | "event.image_removed";
    fileId?: string;
    previousFileId?: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: args.type,
    targetType: "event",
    targetId: args.eventId,
    metadata: {
      ...(args.fileId ? { file_id: args.fileId } : {}),
      ...(args.previousFileId ? { previous_file_id: args.previousFileId } : {}),
    },
  });
};
