import { logger } from "@runsheet/observability";
import type { PubSubPublisher } from "@runsheet/pubsub";

export type PublishWorkspaceMemberInvitedArgs = {
  workspaceId: string;
  invitationId: string;
  correlationId?: string;
  actorId?: string;
};

/**
 * Best-effort, NON-DURABLE additive event. Published AFTER the invite
 * transaction commits; any failure is logged and swallowed so it never affects
 * the mutation result. This deliberately does not replace the invitation email
 * outbox — it is an extra signal. For guaranteed delivery, move publishing
 * behind the outbox pattern (see the @runsheet/pubsub README).
 */
export const publishWorkspaceMemberInvited = async (
  pubsub: PubSubPublisher,
  args: PublishWorkspaceMemberInvitedArgs,
): Promise<void> => {
  try {
    await pubsub.publish(
      "workspaceMemberInvited",
      { workspaceId: args.workspaceId, invitationId: args.invitationId },
      {
        workspaceId: args.workspaceId,
        ...(args.correlationId !== undefined
          ? { correlationId: args.correlationId }
          : {}),
        ...(args.actorId !== undefined ? { actorId: args.actorId } : {}),
      },
    );
  } catch (error) {
    logger.warn({
      err: error,
      event: "pubsub.publish_failed",
      topic: "workspace.member.invited.v1",
      msg: "pubsub.publish_failed",
    });
  }
};
