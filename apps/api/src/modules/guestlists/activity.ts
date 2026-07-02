import type { Repositories } from "@runsheet/database";
import type { ChangedFields } from "@/core/activity/changes";
import { recordActivity } from "@/core/activity/record";

type ActivityBase = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
};

type GuestlistActivityArgs = ActivityBase & {
  guestlistId: string;
  guestlistName: string;
  type:
    | "guestlist.created"
    | "guestlist.updated"
    | "guestlist.archived"
    | "guestlist.restored";
  metadata?: Record<string, unknown>;
};

type CustomFieldActivityArgs = ActivityBase & {
  guestlistId: string;
  customFieldId: string;
  customFieldLabel: string;
  type:
    | "custom_field.created"
    | "custom_field.updated"
    | "custom_field.archived"
    | "custom_field.restored";
  metadata?: Record<string, unknown>;
};

export const recordGuestlistCreated = (
  repos: Repositories,
  args: ActivityBase & { guestlistId: string; guestlistName: string },
): Promise<void> =>
  recordGuestlistActivity(repos, { ...args, type: "guestlist.created" });

export const recordGuestlistUpdated = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    guestlistName: string;
    changes: ChangedFields;
  },
): Promise<void> =>
  recordGuestlistActivity(repos, {
    ...args,
    type: "guestlist.updated",
    metadata: { ...args.changes },
  });

export const recordGuestlistArchived = (
  repos: Repositories,
  args: ActivityBase & { guestlistId: string; guestlistName: string },
): Promise<void> =>
  recordGuestlistActivity(repos, { ...args, type: "guestlist.archived" });

export const recordGuestlistRestored = (
  repos: Repositories,
  args: ActivityBase & { guestlistId: string; guestlistName: string },
): Promise<void> =>
  recordGuestlistActivity(repos, { ...args, type: "guestlist.restored" });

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
  recordCustomFieldActivity(repos, { ...args, type: "custom_field.created" });

export const recordCustomFieldUpdated = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    customFieldId: string;
    customFieldLabel: string;
    changes: ChangedFields;
  },
): Promise<void> =>
  recordCustomFieldActivity(repos, {
    ...args,
    type: "custom_field.updated",
    metadata: { ...args.changes },
  });

export const recordCustomFieldArchived = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    customFieldId: string;
    customFieldLabel: string;
  },
): Promise<void> =>
  recordCustomFieldActivity(repos, { ...args, type: "custom_field.archived" });

export const recordCustomFieldRestored = (
  repos: Repositories,
  args: ActivityBase & {
    guestlistId: string;
    customFieldId: string;
    customFieldLabel: string;
  },
): Promise<void> =>
  recordCustomFieldActivity(repos, { ...args, type: "custom_field.restored" });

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

const recordGuestlistActivity = (
  repos: Repositories,
  args: GuestlistActivityArgs,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: args.type,
    summary: args.guestlistName,
    targetType: "guestlist",
    targetId: args.guestlistId,
    ...(args.metadata ? { metadata: args.metadata } : {}),
  });

const recordCustomFieldActivity = (
  repos: Repositories,
  args: CustomFieldActivityArgs,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: args.type,
    summary: args.customFieldLabel,
    targetType: "custom_field",
    targetId: args.customFieldId,
    metadata: { guestlist_id: args.guestlistId, ...args.metadata },
  });
