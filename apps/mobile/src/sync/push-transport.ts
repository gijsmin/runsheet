import type { Client, CombinedError } from "urql";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import {
  SyncApproveAttendee,
  SyncCheckInAttendee,
  SyncCreateAttendee,
  SyncDeclineAttendee,
  SyncRestoreAttendee,
  SyncUndoCheckIn,
  SyncUpdateAttendee,
} from "@/features/attendees/graphql/push-operations";
import { AppError, fromCombinedError } from "@/lib/app-error";
import type { PushTransport } from "./push-transport.types";

const requireAttendee = (
  error: CombinedError | undefined,
  attendee: SyncAttendeeNode | null | undefined,
): SyncAttendeeNode => {
  if (error) throw fromCombinedError(error);
  if (!attendee) {
    throw new AppError({
      category: "serverFailure",
      message: "Mutation returned no attendee",
    });
  }
  return attendee;
};

/** GraphQL implementation of the outbox dispatch transport. */
export const createPushTransport = (
  getClient: () => Client,
): PushTransport => ({
  createAttendee: async ({ eventId, clientOperationId, input }) => {
    const result = await getClient()
      .mutation(SyncCreateAttendee, {
        eventId,
        input: {
          guestlistId: input.guestlistId,
          name: input.name,
          ...(input.email !== undefined ? { email: input.email } : {}),
          eventDateIds: [...input.eventDateIds],
          customFieldValues: input.customFieldValues.map((value) => ({
            customFieldId: value.customFieldId,
            value: value.value,
          })),
          clientOperationId,
        },
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.createAttendee);
  },

  updateAttendee: async ({
    attendeeServerId,
    clientOperationId,
    expectedVersion,
    input,
  }) => {
    const result = await getClient()
      .mutation(SyncUpdateAttendee, {
        attendeeId: attendeeServerId,
        input: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.email !== undefined ? { email: input.email } : {}),
          ...(input.guestlistId !== undefined
            ? { guestlistId: input.guestlistId }
            : {}),
          ...(input.eventDateIds !== undefined
            ? { eventDateIds: [...input.eventDateIds] }
            : {}),
          ...(input.customFieldValues !== undefined
            ? {
                customFieldValues: input.customFieldValues.map((value) => ({
                  customFieldId: value.customFieldId,
                  value: value.value,
                })),
              }
            : {}),
          ...(expectedVersion !== null ? { expectedVersion } : {}),
          clientOperationId,
        },
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.updateAttendee);
  },

  restoreAttendee: async ({ attendeeServerId }) => {
    const result = await getClient()
      .mutation(SyncRestoreAttendee, { attendeeId: attendeeServerId })
      .toPromise();
    return requireAttendee(result.error, result.data?.restoreAttendee);
  },

  approveAttendee: async ({ attendeeServerId }) => {
    const result = await getClient()
      .mutation(SyncApproveAttendee, { attendeeId: attendeeServerId })
      .toPromise();
    return requireAttendee(result.error, result.data?.approveAttendee);
  },

  declineAttendee: async ({ attendeeServerId }) => {
    const result = await getClient()
      .mutation(SyncDeclineAttendee, { attendeeId: attendeeServerId })
      .toPromise();
    return requireAttendee(result.error, result.data?.declineAttendee);
  },

  checkIn: async ({ attendeeServerId, clientOperationId, eventDateId }) => {
    const result = await getClient()
      .mutation(SyncCheckInAttendee, {
        attendeeId: attendeeServerId,
        input: { eventDateId, clientOperationId },
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.checkInAttendee);
  },

  undoCheckIn: async ({ attendeeServerId, clientOperationId, eventDateId }) => {
    const result = await getClient()
      .mutation(SyncUndoCheckIn, {
        attendeeId: attendeeServerId,
        eventDateId,
        clientOperationId,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.undoAttendeeCheckIn);
  },
});
