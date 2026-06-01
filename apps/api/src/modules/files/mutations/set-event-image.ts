import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventSettingsWritePermission } from "@/modules/events/helpers/permissions";
import { deriveScheduleState } from "@/modules/events/helpers/schedule-state";
import { toEventParent } from "@/modules/events/mapper";
import {
  recordEventImageChanged,
  recordFileLinked,
  recordFileUnlinked,
} from "../activity";
import { loadLinkableFile } from "../helpers/linking";

export const setEventImageResolver: NonNullable<
  MutationResolvers["setEventImage"]
> = async (_parent, { eventId, fileId }, ctx) => {
  const current = await ctx.repos.events.findById(eventId);
  assertEventExists(current);
  const access = await requireEventSettingsWritePermission(ctx, {
    workspaceId: current.workspaceId,
    eventId,
    writePermission: "event.update",
  });
  assertEventEditable(current);
  const dates = await ctx.repos.eventDates.listForEvent(eventId);

  if (fileId === current.imageFileId) {
    return toEventParent(
      current,
      deriveScheduleState({ status: current.status, dates }),
    );
  }

  if (!fileId) {
    if (!current.imageFileId) {
      return toEventParent(
        current,
        deriveScheduleState({ status: current.status, dates }),
      );
    }
    const updated = await ctx.db.transaction(async ({ repos }) => {
      const row = await repos.events.setImageFileId({
        id: eventId,
        fileId: null,
        updatedBy: access.membership.userId,
      });
      assertFound(row, "Event not found");
      await recordFileUnlinked(repos, {
        workspaceId: current.workspaceId,
        eventId,
        actorUserId: access.membership.userId,
        previousFileId: current.imageFileId as string,
        targetType: "event",
        targetId: eventId,
      });
      await recordEventImageChanged(repos, {
        workspaceId: current.workspaceId,
        eventId,
        actorUserId: access.membership.userId,
        type: "event.image_removed",
        previousFileId: current.imageFileId as string,
      });
      return row;
    });
    return toEventParent(
      updated,
      deriveScheduleState({ status: updated.status, dates }),
    );
  }

  const file = await loadLinkableFile(ctx, {
    fileId,
    kind: "event_image",
    workspaceId: current.workspaceId,
    eventId,
    currentFileId: current.imageFileId,
  });

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const activeFile = await repos.files.guardUploadedActive(fileId);
    if (!activeFile) {
      throw new ApiError("FILE_ALREADY_DELETED", "File is already deleted");
    }
    const row = await repos.events.setImageFileId({
      id: eventId,
      fileId,
      updatedBy: access.membership.userId,
    });
    if (!row) {
      throw new ApiError("FILE_ALREADY_DELETED", "File is already deleted");
    }
    await recordFileLinked(repos, {
      file: file as typeof file & { workspaceId: string },
      actorUserId: access.membership.userId,
      targetType: "event",
      targetId: eventId,
      previousFileId: current.imageFileId,
    });
    const eventActivity = {
      workspaceId: current.workspaceId,
      eventId,
      actorUserId: access.membership.userId,
      type: current.imageFileId ? "event.image_changed" : "event.image_added",
      fileId,
      ...(current.imageFileId ? { previousFileId: current.imageFileId } : {}),
    } as const;
    await recordEventImageChanged(repos, eventActivity);
    return row;
  });

  return toEventParent(
    updated,
    deriveScheduleState({ status: updated.status, dates }),
  );
};
