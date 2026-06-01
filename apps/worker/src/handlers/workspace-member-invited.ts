import { logger } from "@runsheet/observability";
import type { MessageHandler } from "@runsheet/pubsub";

/**
 * Idempotent, side-effect-light example handler. Pub/Sub delivery is
 * at-least-once, so this may run more than once for the same message id. It only
 * logs the typed payload/metadata — it does not bypass the invitation email
 * outbox or any existing flow.
 */
export const workspaceMemberInvitedHandler: MessageHandler<
  "workspaceMemberInvited"
> = async (message) => {
  logger.info({
    event: "pubsub.handled",
    topic: "workspace.member.invited.v1",
    messageId: message.id,
    workspaceId: message.payload.workspaceId,
    invitationId: message.payload.invitationId,
    deliveryAttempt: message.metadata.deliveryAttempt,
    msg: "pubsub.handled",
  });
};
