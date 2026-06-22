import type { Repositories } from "@runsheet/database";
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
    metadata: { added: [...args.added] },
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
    metadata: { removed: [...args.removed] },
  });
