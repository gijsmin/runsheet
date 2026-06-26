import type { Repositories, TemplateAssignment } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

type ActivityBase = {
  workspaceId: string;
  eventId: string;
  actorUserId: string;
};

type TemplateRef = ActivityBase & {
  templateId: string;
  templateName: string;
};

/**
 * Change metadata: bounded fields (`type`) carry `{ from, to }`; free-text and
 * content fields carry `{ changed: true }` only — never raw values, URLs, or
 * storage keys (the metadata denylist also rejects unsafe keys).
 */
export type TemplateChangeMetadata = Record<
  string,
  { from: unknown; to: unknown } | { changed: true }
>;

export const recordTemplateCreated = (
  repos: Repositories,
  args: TemplateRef,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "template.created",
    summary: args.templateName,
    targetType: "template",
    targetId: args.templateId,
  });

export const recordTemplateUpdated = (
  repos: Repositories,
  args: TemplateRef & { changes: TemplateChangeMetadata },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "template.updated",
    summary: args.templateName,
    targetType: "template",
    targetId: args.templateId,
    metadata: { ...args.changes },
  });

export const recordTemplateArchived = (
  repos: Repositories,
  args: TemplateRef,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "template.archived",
    summary: args.templateName,
    targetType: "template",
    targetId: args.templateId,
  });

export const recordTemplateRestored = (
  repos: Repositories,
  args: TemplateRef,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "template.restored",
    summary: args.templateName,
    targetType: "template",
    targetId: args.templateId,
  });

export const recordTemplateMediaAdded = (
  repos: Repositories,
  args: TemplateRef & { added: readonly string[] },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "template.media_added",
    summary: args.templateName,
    targetType: "template",
    targetId: args.templateId,
    metadata: { added: args.added },
  });

export const recordTemplateMediaRemoved = (
  repos: Repositories,
  args: TemplateRef & { removed: readonly string[] },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "template.media_removed",
    summary: args.templateName,
    targetType: "template",
    targetId: args.templateId,
    metadata: { removed: args.removed },
  });

/**
 * Records a template assignment being set (or a slot marked `disabled`). Targets
 * the guestlist for a guestlist-level slot, else the event. Metadata carries
 * only non-secret slot ids.
 */
export const recordTemplateAssignmentSet = (
  repos: Repositories,
  args: ActivityBase & {
    assignment: TemplateAssignment;
    guestlistName: string | null;
  },
): Promise<void> => {
  const a = args.assignment;
  return recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "template.assignment_set",
    summary: args.guestlistName ?? "Event default",
    targetType: a.guestlistId ? "guestlist" : "event",
    targetId: a.guestlistId ?? args.eventId,
    metadata: {
      template_type: a.templateType,
      guestlist_id: a.guestlistId,
      segment_id: a.segmentId,
      mode: a.mode,
      template_id: a.templateId,
    },
  });
};

/** Records a template assignment being cleared (slot row removed). */
export const recordTemplateAssignmentCleared = (
  repos: Repositories,
  args: ActivityBase & {
    assignment: TemplateAssignment;
    guestlistName: string | null;
  },
): Promise<void> => {
  const a = args.assignment;
  return recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "template.assignment_cleared",
    summary: args.guestlistName ?? "Event default",
    targetType: a.guestlistId ? "guestlist" : "event",
    targetId: a.guestlistId ?? args.eventId,
    metadata: {
      template_type: a.templateType,
      guestlist_id: a.guestlistId,
      segment_id: a.segmentId,
    },
  });
};
