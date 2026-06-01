import type { MutationResolvers } from "@generated/resolvers";
import type { Repositories, Workspace } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { enqueueDeactivationSubscriptionCancel } from "@/modules/billing/helpers/enqueue-deactivation-cancel";
import { publishBillingActionRequested } from "@/modules/billing/helpers/publish-billing-action-requested";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import {
  assertWorkspaceOwnerSystemRole,
  requireWorkspacePermission,
} from "@/modules/workspaces/members/access";
import { userDisplayLabel } from "../members/labels";
import { recordWorkspaceDeactivated } from "../workspace/activity";
import { toGraphQLWorkspace } from "../workspace/mapper";

/** Deactivates a workspace without deleting any workspace-owned data. */
export const deactivateWorkspaceResolver: NonNullable<
  MutationResolvers["deactivateWorkspace"]
> = async (_parent, { workspaceId }, ctx) => {
  requireAuth(ctx);
  // `allowDeactivated: true` so a repeat deactivate-on-deactivated by the Owner
  // surfaces `WORKSPACE_ALREADY_DEACTIVATED` instead of being masked as
  // `NOT_FOUND` by the membership/workspace existence guards.
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.deactivate",
    { allowDeactivated: true },
  );
  assertWorkspaceOwnerSystemRole(access);
  const actorLabel = userDisplayLabel(ctx.user);

  const { workspace, billingOutboxId, emailOutboxIds } =
    await ctx.db.transaction(async ({ repos }) => {
      const now = new Date();
      const deactivated = await repos.workspaces.deactivateIfActive({
        id: workspaceId,
        deactivatedAt: now,
        deactivatedBy: access.membership.userId,
        updatedAt: now,
      });
      if (!deactivated) {
        throw new ApiError(
          "WORKSPACE_ALREADY_DEACTIVATED",
          "Workspace is already deactivated",
        );
      }

      await recordWorkspaceDeactivated(repos, {
        workspaceId,
        actorUserId: access.membership.userId,
        actorLabel,
        workspaceName: deactivated.name,
      });

      const cancelAction = await enqueueDeactivationSubscriptionCancel(
        repos,
        workspaceId,
      );

      const queuedEmailOutboxIds = await enqueueWorkspaceDeactivatedEmails(
        repos,
        {
          workspace: deactivated,
          actorUserId: access.membership.userId,
          actorLabel,
          deactivatedAt: now,
        },
      );

      return {
        workspace: deactivated,
        billingOutboxId: cancelAction?.id,
        emailOutboxIds: queuedEmailOutboxIds,
      };
    });

  // Best-effort, post-commit triggers over the durable outbox rows. There is no
  // poller fallback, so publish failures are logged for manual recovery.
  if (billingOutboxId) {
    await publishBillingActionRequested(ctx.pubsub, {
      workspaceId,
      outboxId: billingOutboxId,
      correlationId: ctx.requestId,
      ...(ctx.session ? { actorId: ctx.session.userId } : {}),
    });
  }
  for (const outboxId of emailOutboxIds) {
    await publishEmailSendRequested(ctx.pubsub, {
      outboxId,
      workspaceId,
      correlationId: ctx.requestId,
      ...(ctx.session ? { actorId: ctx.session.userId } : {}),
    });
  }

  return { workspace: toGraphQLWorkspace(workspace) };
};

const enqueueWorkspaceDeactivatedEmails = async (
  repos: Repositories,
  args: {
    workspace: Workspace;
    actorUserId: string;
    actorLabel: string;
    deactivatedAt: Date;
  },
): Promise<string[]> => {
  const outboxIds: string[] = [];
  try {
    const memberships = await repos.workspaceMemberships.listForWorkspace({
      workspaceId: args.workspace.id,
      statuses: ["active"],
    });
    const recipientIds = memberships
      .filter((membership) => membership.userId !== args.actorUserId)
      .map((membership) => membership.userId);
    const users = await repos.users.findByIds({ ids: recipientIds });

    for (const user of users) {
      const result = await enqueueEmail(repos, env.email, {
        to: user.email,
        recipientUserId: user.id,
        dedupeKey: `workspace_deactivated:${args.workspace.id}:${args.deactivatedAt.toISOString()}:${user.id}`,
        input: {
          templateKey: "system.workspace_deactivated.v1",
          locale: user.language,
          workspaceName: args.workspace.name,
          deactivatedByName: args.actorLabel,
          deactivatedAt: args.deactivatedAt,
        },
        metadata: {
          workspaceId: args.workspace.id,
          source: "system",
          criticality: "best_effort",
        },
      });
      if (result.status === "queued") outboxIds.push(result.id);
    }
  } catch (err) {
    logger.warn({
      workspace_id: args.workspace.id,
      reason: safeErrorName(err),
      msg: "workspaces.deactivation_email_enqueue_failed",
    });
  }
  return outboxIds;
};

const safeErrorName = (err: unknown): string =>
  err instanceof Error && err.name ? err.name : "Error";
