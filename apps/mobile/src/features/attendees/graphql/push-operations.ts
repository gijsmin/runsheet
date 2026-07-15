import { graphql } from "@/graphql";
import { SyncAttendee } from "./sync-operations";

/**
 * Outbox mutations. Creates and concurrency-sensitive writes carry
 * clientOperationId; remaining state-setting mutations are idempotent by
 * behavior, so every document is safe to replay after an ambiguous failure.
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
  mutation SyncApproveAttendee($attendeeId: ID!, $includeItems: Boolean, $clientOperationId: String, $withItems: Boolean!) {
    approveAttendee(attendeeId: $attendeeId, includeItems: $includeItems, clientOperationId: $clientOperationId) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

// `$includeItems` decides the items; `$withItems` merely selects the field.
// The operation id prevents a lost-response retry from resolving units that
// became pending only after the original decision committed.
export const SyncApproveAttendee = graphql.persisted<
  typeof SyncApproveAttendeeDocument
>("SyncApproveAttendee", SyncApproveAttendeeDocument);

const SyncDeclineAttendeeDocument = graphql(
  `
  mutation SyncDeclineAttendee($attendeeId: ID!, $includeItems: Boolean, $clientOperationId: String, $withItems: Boolean!) {
    declineAttendee(attendeeId: $attendeeId, includeItems: $includeItems, clientOperationId: $clientOperationId) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncDeclineAttendee = graphql.persisted<
  typeof SyncDeclineAttendeeDocument
>("SyncDeclineAttendee", SyncDeclineAttendeeDocument);

// Remark acks need the remarks list back (to swap the local placeholder for
// the server's row), but the field throws without `attendee.remarks.view` —
// so it rides its own flag, like assignedItems does on the shared fragment.
const SyncCreateAttendeeRemarkDocument = graphql(
  `
  mutation SyncCreateAttendeeRemark(
    $attendeeId: ID!
    $input: CreateAttendeeRemarkInput!
    $withItems: Boolean!
    $withRemarks: Boolean!
  ) {
    createAttendeeRemark(attendeeId: $attendeeId, input: $input) {
      ...SyncAttendee
      remarks @include(if: $withRemarks) {
        id
        body
        createdAt
        updatedAt
        createdBy {
          firstName
          lastName
        }
        createdByTitle
      }
    }
  }
`,
  [SyncAttendee],
);

export const SyncCreateAttendeeRemark = graphql.persisted<
  typeof SyncCreateAttendeeRemarkDocument
>("SyncCreateAttendeeRemark", SyncCreateAttendeeRemarkDocument);

const SyncUpdateAttendeeRemarkDocument = graphql(
  `
  mutation SyncUpdateAttendeeRemark(
    $remarkId: ID!
    $input: UpdateAttendeeRemarkInput!
    $withItems: Boolean!
    $withRemarks: Boolean!
  ) {
    updateAttendeeRemark(remarkId: $remarkId, input: $input) {
      ...SyncAttendee
      remarks @include(if: $withRemarks) {
        id
        body
        createdAt
        updatedAt
        createdBy {
          firstName
          lastName
        }
        createdByTitle
      }
    }
  }
`,
  [SyncAttendee],
);

// No clientOperationId: setting the same body twice converges, so blind
// replays are safe. Create is different — it carries one in its input.
export const SyncUpdateAttendeeRemark = graphql.persisted<
  typeof SyncUpdateAttendeeRemarkDocument
>("SyncUpdateAttendeeRemark", SyncUpdateAttendeeRemarkDocument);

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
