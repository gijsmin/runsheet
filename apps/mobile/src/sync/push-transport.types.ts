import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import type {
  AttendeeCreatePayload,
  AttendeeUpdatePayload,
} from "./outbox-types";

/**
 * Server mutations used by the push runner. Every call carries the outbox
 * operation's idempotency key as clientOperationId — replays return the
 * original result instead of duplicating work. GraphQL implementation in
 * push-transport.ts; tests inject fakes. Methods throw AppError.
 */
export type PushTransport = {
  createAttendee: (args: {
    eventId: string;
    clientOperationId: string;
    input: AttendeeCreatePayload;
  }) => Promise<SyncAttendeeNode>;
  updateAttendee: (args: {
    attendeeServerId: string;
    clientOperationId: string;
    expectedVersion: number | null;
    input: AttendeeUpdatePayload;
  }) => Promise<SyncAttendeeNode>;
  /** Idempotent server-side; carries no clientOperationId. */
  restoreAttendee: (args: {
    attendeeServerId: string;
  }) => Promise<SyncAttendeeNode>;
  /** Idempotent; dispatched without includeItems (never touches items). */
  approveAttendee: (args: {
    attendeeServerId: string;
  }) => Promise<SyncAttendeeNode>;
  declineAttendee: (args: {
    attendeeServerId: string;
  }) => Promise<SyncAttendeeNode>;
  checkIn: (args: {
    attendeeServerId: string;
    clientOperationId: string;
    eventDateId: string | null;
  }) => Promise<SyncAttendeeNode>;
  undoCheckIn: (args: {
    attendeeServerId: string;
    clientOperationId: string;
    eventDateId: string | null;
  }) => Promise<SyncAttendeeNode>;
};
