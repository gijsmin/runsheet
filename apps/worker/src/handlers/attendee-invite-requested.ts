import { logger } from "@runsheet/observability";
import type { MessageHandler } from "@runsheet/pubsub";

/**
 * Idempotent, side-effect-light example handler for the illustrative
 * `attendee.invite.requested.v1` command. Logs the typed payload/metadata only.
 */
export const attendeeInviteRequestedHandler: MessageHandler<
  "attendeeInviteRequested"
> = async (message) => {
  logger.info({
    event: "pubsub.handled",
    topic: "attendee.invite.requested.v1",
    messageId: message.id,
    workspaceId: message.payload.workspaceId,
    eventId: message.payload.eventId,
    attendeeId: message.payload.attendeeId,
    invitationId: message.payload.invitationId,
    msg: "pubsub.handled",
  });
};
