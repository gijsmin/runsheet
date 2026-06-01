import type { Repositories } from "@runsheet/database";
import type { ChangedFields } from "@/core/activity/changes";
import { recordActivity } from "@/core/activity/record";

const WORKSPACE_ACTIVITY_FIELD_KEYS = {
  defaultTimezone: "default_timezone",
  defaultLocale: "default_locale",
  startOfWeek: "start_of_week",
} as const;

/** Records a workspace creation activity row. */
export const recordWorkspaceCreated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    workspaceName: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.created",
    summary: args.workspaceName,
    targetType: "workspace",
    targetId: args.workspaceId,
  });
};

/** Records a workspace field update activity row with per-field diffs. */
export const recordWorkspaceUpdated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    workspaceName: string;
    changes: ChangedFields;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.updated",
    summary: args.workspaceName,
    targetType: "workspace",
    targetId: args.workspaceId,
    metadata: toWorkspaceActivityChanges(args.changes),
  });
};

const toWorkspaceActivityChanges = (changes: ChangedFields): ChangedFields => {
  const metadata: ChangedFields = {};
  for (const [key, value] of Object.entries(changes)) {
    const metadataKey =
      WORKSPACE_ACTIVITY_FIELD_KEYS[
        key as keyof typeof WORKSPACE_ACTIVITY_FIELD_KEYS
      ] ?? key;
    metadata[metadataKey] = value;
  }
  return metadata;
};

/** Records a reversible workspace deactivation activity row. */
export const recordWorkspaceDeactivated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    actorLabel: string;
    workspaceName: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    actorLabel: args.actorLabel,
    type: "workspace.deactivated",
    summary: `${args.actorLabel} deactivated ${args.workspaceName}`,
    targetType: "workspace",
    targetId: args.workspaceId,
  });
};

/** Records a reversible workspace restore activity row. */
export const recordWorkspaceRestored = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    actorLabel: string;
    workspaceName: string;
    previouslyDeactivatedAt: Date;
    previouslyDeactivatedBy: string | null;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    actorLabel: args.actorLabel,
    type: "workspace.restored",
    summary: `${args.actorLabel} restored ${args.workspaceName}`,
    targetType: "workspace",
    targetId: args.workspaceId,
    metadata: {
      previously_deactivated_at: args.previouslyDeactivatedAt.toISOString(),
      previously_deactivated_by: args.previouslyDeactivatedBy,
    },
  });
};
