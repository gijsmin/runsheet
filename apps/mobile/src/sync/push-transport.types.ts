import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import type {
  AttendeeCreatePayload,
  AttendeeUpdatePayload,
  ItemAssignPayload,
} from "./outbox-types";

/**
 * Every mutation returns the attendee, so `withItems` decides whether the
 * response carries `assignedItems` at all. The server throws on that field for
 * a viewer holding neither `item.view` nor `item.assign` — a thrown field would
 * fail the whole call, so the push runner passes what the cached event
 * permissions allow. `false` means "we didn't ask", and the local rows survive.
 */
type WithItems = { withItems: boolean };

/**
 * Server mutations used by the push runner. Attendee writes carry the outbox
 * operation's idempotency key as clientOperationId — replays return the original
 * result instead of duplicating work. GraphQL implementation in
 * push-transport.ts; tests inject fakes. Methods throw AppError.
 */
export type PushTransport = {
  createAttendee: (
    args: WithItems & {
      eventId: string;
      clientOperationId: string;
      input: AttendeeCreatePayload;
    },
  ) => Promise<SyncAttendeeNode>;
  updateAttendee: (
    args: WithItems & {
      attendeeServerId: string;
      clientOperationId: string;
      expectedVersion: number | null;
      input: AttendeeUpdatePayload;
    },
  ) => Promise<SyncAttendeeNode>;
  /** Idempotent server-side; carries no clientOperationId. */
  restoreAttendee: (
    args: WithItems & { attendeeServerId: string },
  ) => Promise<SyncAttendeeNode>;
  /**
   * Idempotent. `includeItems` extends the decision to the attendee's PENDING
   * item units in the same server transaction (requires `item.approve`);
   * approved and issued units are never touched.
   */
  approveAttendee: (
    args: WithItems & { attendeeServerId: string; includeItems: boolean },
  ) => Promise<SyncAttendeeNode>;
  declineAttendee: (
    args: WithItems & { attendeeServerId: string; includeItems: boolean },
  ) => Promise<SyncAttendeeNode>;
  checkIn: (
    args: WithItems & {
      attendeeServerId: string;
      clientOperationId: string;
      eventDateId: string | null;
    },
  ) => Promise<SyncAttendeeNode>;
  undoCheckIn: (
    args: WithItems & {
      attendeeServerId: string;
      clientOperationId: string;
      eventDateId: string | null;
    },
  ) => Promise<SyncAttendeeNode>;

  /**
   * The one item mutation that duplicates on replay, hence the operation id.
   * Quantity N creates N unit rows server-side — there is no quantity column.
   */
  assignItem: (
    args: WithItems & {
      attendeeServerId: string;
      clientOperationId: string;
      input: ItemAssignPayload;
    },
  ) => Promise<SyncAttendeeNode>;
  /** Soft-delete of one unit. An already-removed unit answers NOT_FOUND. */
  removeAssignedItem: (
    args: WithItems & { assignedItemId: string },
  ) => Promise<SyncAttendeeNode>;
  /** Batch status changes; a unit already at the target status is a no-op. */
  approveAssignedItems: (
    args: WithItems & { assignedItemIds: readonly string[] },
  ) => Promise<SyncAttendeeNode>;
  declineAssignedItems: (
    args: WithItems & { assignedItemIds: readonly string[] },
  ) => Promise<SyncAttendeeNode>;
  /** PLURAL on purpose: it skips ineligible units. The singular form rejects a replay. */
  issueAssignedItems: (
    args: WithItems & { assignedItemIds: readonly string[] },
  ) => Promise<SyncAttendeeNode>;
  undoIssueAssignedItems: (
    args: WithItems & { assignedItemIds: readonly string[] },
  ) => Promise<SyncAttendeeNode>;

  /**
   * Remark writes. `withRemarks` mirrors `withItems`: the remarks field throws
   * without `attendee.remarks.view`, and the ack needs it to swap the local
   * placeholder for the server's row. Create carries the operation id (a blind
   * replay would otherwise duplicate the remark); update is an absolute body.
   */
  createAttendeeRemark: (
    args: WithItems & {
      attendeeServerId: string;
      clientOperationId: string;
      body: string;
      withRemarks: boolean;
    },
  ) => Promise<SyncAttendeeNode>;
  updateAttendeeRemark: (
    args: WithItems & {
      remarkServerId: string;
      body: string;
      withRemarks: boolean;
    },
  ) => Promise<SyncAttendeeNode>;
};
