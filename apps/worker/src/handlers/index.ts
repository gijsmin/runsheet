import type { PubSubHandlers } from "@runsheet/pubsub";
import { attendeeInviteRequestedHandler } from "./attendee-invite-requested";
import { createBillingActionRequestedHandler } from "./billing-action-requested";
import type { PubSubHandlerDeps } from "./deps";
import { createEmailSendRequestedHandler } from "./email-send-requested";
import { workspaceMemberInvitedHandler } from "./workspace-member-invited";

export type { PubSubHandlerDeps } from "./deps";

/**
 * Builds the worker-side message handler registry, one handler per file under
 * this folder. Stateful handlers (email/billing outbox triggers) are closed over
 * the runtime `deps`; the log-only example handlers ignore them. Each handler
 * MUST be idempotent (Pub/Sub delivery is at-least-once). A throwing handler
 * yields a non-2xx push response so GCP redelivers.
 */
export const createPubSubHandlers = (
  deps: PubSubHandlerDeps,
): PubSubHandlers => ({
  workspaceMemberInvited: workspaceMemberInvitedHandler,
  attendeeInviteRequested: attendeeInviteRequestedHandler,
  emailSendRequested: createEmailSendRequestedHandler(deps),
  billingActionRequested: createBillingActionRequestedHandler(deps),
});
