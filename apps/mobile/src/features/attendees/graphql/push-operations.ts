import { graphql } from "@/graphql";
import { SyncAttendee } from "./sync-operations";

/**
 * Outbox mutations. Every call carries clientOperationId — the server stores
 * a receipt per (workspace, id) and replays return the original result, so
 * the push runner may retry any of these after an ambiguous network failure.
 */

const SyncCreateAttendeeDocument = graphql(
  `
  mutation SyncCreateAttendee($eventId: ID!, $input: CreateAttendeeInput!, $withItems: Boolean!) {
    createAttendee(eventId: $eventId, input: $input) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncCreateAttendee = graphql.persisted<
  typeof SyncCreateAttendeeDocument
>("SyncCreateAttendee", SyncCreateAttendeeDocument);

const SyncUpdateAttendeeDocument = graphql(
  `
  mutation SyncUpdateAttendee($attendeeId: ID!, $input: UpdateAttendeeInput!, $withItems: Boolean!) {
    updateAttendee(attendeeId: $attendeeId, input: $input) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncUpdateAttendee = graphql.persisted<
  typeof SyncUpdateAttendeeDocument
>("SyncUpdateAttendee", SyncUpdateAttendeeDocument);

const SyncRestoreAttendeeDocument = graphql(
  `
  mutation SyncRestoreAttendee($attendeeId: ID!, $withItems: Boolean!) {
    restoreAttendee(attendeeId: $attendeeId) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

// No clientOperationId: restoreAttendee is idempotent server-side (restoring
// a non-deleted attendee returns the row), so plain replays are safe.
export const SyncRestoreAttendee = graphql.persisted<
  typeof SyncRestoreAttendeeDocument
>("SyncRestoreAttendee", SyncRestoreAttendeeDocument);

const SyncApproveAttendeeDocument = graphql(
  `
  mutation SyncApproveAttendee($attendeeId: ID!, $withItems: Boolean!) {
    approveAttendee(attendeeId: $attendeeId) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

// No clientOperationId, and never the mutation's own `includeItems` argument:
// approve is idempotent on the attendee, and must not decide items from the
// floor. (`$withItems` below only selects the field, it does not approve them.)
export const SyncApproveAttendee = graphql.persisted<
  typeof SyncApproveAttendeeDocument
>("SyncApproveAttendee", SyncApproveAttendeeDocument);

const SyncDeclineAttendeeDocument = graphql(
  `
  mutation SyncDeclineAttendee($attendeeId: ID!, $withItems: Boolean!) {
    declineAttendee(attendeeId: $attendeeId) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncDeclineAttendee = graphql.persisted<
  typeof SyncDeclineAttendeeDocument
>("SyncDeclineAttendee", SyncDeclineAttendeeDocument);

const SyncCheckInAttendeeDocument = graphql(
  `
  mutation SyncCheckInAttendee($attendeeId: ID!, $input: CheckInAttendeeInput!, $withItems: Boolean!) {
    checkInAttendee(attendeeId: $attendeeId, input: $input) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncCheckInAttendee = graphql.persisted<
  typeof SyncCheckInAttendeeDocument
>("SyncCheckInAttendee", SyncCheckInAttendeeDocument);

const SyncUndoCheckInDocument = graphql(
  `
  mutation SyncUndoCheckIn(
    $attendeeId: ID!
    $eventDateId: ID
    $clientOperationId: String
    $withItems: Boolean!
  ) {
    undoAttendeeCheckIn(
      attendeeId: $attendeeId
      eventDateId: $eventDateId
      clientOperationId: $clientOperationId
    ) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncUndoCheckIn = graphql.persisted<
  typeof SyncUndoCheckInDocument
>("SyncUndoCheckIn", SyncUndoCheckInDocument);
