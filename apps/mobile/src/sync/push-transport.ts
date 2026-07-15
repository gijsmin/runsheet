import type { Client, CombinedError } from "urql";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import {
  SyncApproveAttendee,
  SyncCheckInAttendee,
  SyncCreateAttendee,
  SyncCreateAttendeeRemark,
  SyncDeclineAttendee,
  SyncRestoreAttendee,
  SyncUndoCheckIn,
  SyncUpdateAttendee,
  SyncUpdateAttendeeRemark,
} from "@/features/attendees/graphql/push-operations";
import {
  SyncApproveAssignedItems,
  SyncAssignItem,
  SyncDeclineAssignedItems,
  SyncIssueAssignedItems,
  SyncRevokeAssignedItems,
  SyncRemoveAssignedItem,
  SyncUndoIssueAssignedItems,
} from "@/features/items/graphql/item-operations";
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
  createAttendee: async ({ eventId, clientOperationId, input, withItems }) => {
    const result = await getClient()
      .mutation(SyncCreateAttendee, {
        eventId,
        withItems,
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
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncUpdateAttendee, {
        attendeeId: attendeeServerId,
        withItems,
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

  restoreAttendee: async ({ attendeeServerId, withItems }) => {
    const result = await getClient()
      .mutation(SyncRestoreAttendee, {
        attendeeId: attendeeServerId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.restoreAttendee);
  },

  approveAttendee: async ({
    attendeeServerId,
    includeItems,
    clientOperationId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncApproveAttendee, {
        attendeeId: attendeeServerId,
        includeItems,
        clientOperationId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.approveAttendee);
  },

  declineAttendee: async ({
    attendeeServerId,
    includeItems,
    clientOperationId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncDeclineAttendee, {
        attendeeId: attendeeServerId,
        includeItems,
        clientOperationId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.declineAttendee);
  },

  checkIn: async ({
    attendeeServerId,
    clientOperationId,
    eventDateId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncCheckInAttendee, {
        attendeeId: attendeeServerId,
        withItems,
        input: { eventDateId, clientOperationId },
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.checkInAttendee);
  },

  undoCheckIn: async ({
    attendeeServerId,
    clientOperationId,
    eventDateId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncUndoCheckIn, {
        attendeeId: attendeeServerId,
        eventDateId,
        clientOperationId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.undoAttendeeCheckIn);
  },

  assignItem: async ({
    attendeeServerId,
    clientOperationId,
    input,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncAssignItem, {
        attendeeId: attendeeServerId,
        withItems,
        input: {
          itemId: input.itemId,
          ...(input.eventDateId !== null
            ? { eventDateId: input.eventDateId }
            : {}),
          quantity: input.quantity,
          ...(input.approvalIntent !== null
            ? { approvalIntent: input.approvalIntent }
            : {}),
          clientOperationId,
        },
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.assignItem);
  },

  removeAssignedItem: async ({ assignedItemId, withItems }) => {
    const result = await getClient()
      .mutation(SyncRemoveAssignedItem, { assignedItemId, withItems })
      .toPromise();
    return requireAttendee(result.error, result.data?.removeAssignedItem);
  },

  approveAssignedItems: async ({
    assignedItemIds,
    clientOperationId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncApproveAssignedItems, {
        assignedItemIds: [...assignedItemIds],
        clientOperationId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.approveAssignedItems);
  },

  declineAssignedItems: async ({
    assignedItemIds,
    clientOperationId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncDeclineAssignedItems, {
        assignedItemIds: [...assignedItemIds],
        clientOperationId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.declineAssignedItems);
  },

  revokeAssignedItems: async ({
    assignedItemIds,
    clientOperationId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncRevokeAssignedItems, {
        assignedItemIds: [...assignedItemIds],
        clientOperationId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.revokeAssignedItems);
  },

  issueAssignedItems: async ({
    assignedItemIds,
    clientOperationId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncIssueAssignedItems, {
        assignedItemIds: [...assignedItemIds],
        clientOperationId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.issueAssignedItems);
  },

  undoIssueAssignedItems: async ({
    assignedItemIds,
    clientOperationId,
    withItems,
  }) => {
    const result = await getClient()
      .mutation(SyncUndoIssueAssignedItems, {
        assignedItemIds: [...assignedItemIds],
        clientOperationId,
        withItems,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.undoIssueAssignedItems);
  },

  createAttendeeRemark: async ({
    attendeeServerId,
    clientOperationId,
    body,
    withItems,
    withRemarks,
  }) => {
    const result = await getClient()
      .mutation(SyncCreateAttendeeRemark, {
        attendeeId: attendeeServerId,
        input: { body, clientOperationId },
        withItems,
        withRemarks,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.createAttendeeRemark);
  },

  updateAttendeeRemark: async ({
    remarkServerId,
    body,
    clientOperationId,
    withItems,
    withRemarks,
  }) => {
    const result = await getClient()
      .mutation(SyncUpdateAttendeeRemark, {
        remarkId: remarkServerId,
        input: { body, clientOperationId },
        withItems,
        withRemarks,
      })
      .toPromise();
    return requireAttendee(result.error, result.data?.updateAttendeeRemark);
  },
});
