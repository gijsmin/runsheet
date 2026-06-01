import type { Repositories } from "@runsheet/database";
import type { ChangedFields } from "@/core/activity/changes";
import { recordActivity } from "@/core/activity/record";

type ActivityBase = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
};

export const recordGuestlistCreated = (
  repos: Repositories,
  args: ActivityBase & { guestlistId: string; guestlistName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "guestlist.created",
    summary: args.guestlistName,
    targetType: "guestlist",
    targetId: args.guestlistId,
  });

export const recordGuestlistUpdated = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    guestlistName: string;
    changes: ChangedFields;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "guestlist.updated",
    summary: args.guestlistName,
    targetType: "guestlist",
    targetId: args.guestlistId,
    metadata: { ...args.changes },
  });

export const recordGuestlistArchived = (
  repos: Repositories,
  args: ActivityBase & { guestlistId: string; guestlistName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "guestlist.archived",
    summary: args.guestlistName,
    targetType: "guestlist",
    targetId: args.guestlistId,
  });

export const recordGuestlistRestored = (
  repos: Repositories,
  args: ActivityBase & { guestlistId: string; guestlistName: string },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "guestlist.restored",
    summary: args.guestlistName,
    targetType: "guestlist",
    targetId: args.guestlistId,
  });

export const recordGuestlistsReordered = (
  repos: Repositories,
  args: ActivityBase & { orderedIds: readonly string[] },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "guestlist.reordered",
    summary: "Guestlists reordered",
    targetType: "event",
    targetId: args.eventId,
    metadata: { ordered_ids: [...args.orderedIds] },
  });

export const recordCustomFieldCreated = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    customFieldId: string;
    customFieldLabel: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "custom_field.created",
    summary: args.customFieldLabel,
    targetType: "custom_field",
    targetId: args.customFieldId,
    metadata: { guestlist_id: args.guestlistId },
  });

export const recordCustomFieldUpdated = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    customFieldId: string;
    customFieldLabel: string;
    changes: ChangedFields;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "custom_field.updated",
    summary: args.customFieldLabel,
    targetType: "custom_field",
    targetId: args.customFieldId,
    metadata: { guestlist_id: args.guestlistId, ...args.changes },
  });

export const recordCustomFieldArchived = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    customFieldId: string;
    customFieldLabel: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "custom_field.archived",
    summary: args.customFieldLabel,
    targetType: "custom_field",
    targetId: args.customFieldId,
    metadata: { guestlist_id: args.guestlistId },
  });

export const recordCustomFieldRestored = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    customFieldId: string;
    customFieldLabel: string;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "custom_field.restored",
    summary: args.customFieldLabel,
    targetType: "custom_field",
    targetId: args.customFieldId,
    metadata: { guestlist_id: args.guestlistId },
  });

export const recordCustomFieldsReordered = (
  repos: Repositories,
  args: ActivityBase & { guestlistId: string; orderedIds: readonly string[] },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "custom_field.reordered",
    summary: "Custom fields reordered",
    targetType: "guestlist",
    targetId: args.guestlistId,
    metadata: { ordered_ids: [...args.orderedIds] },
  });
