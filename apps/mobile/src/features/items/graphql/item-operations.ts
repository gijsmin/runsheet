import { SyncAttendee } from "@/features/attendees/graphql/sync-operations";
import { graphql } from "@/graphql";

/**
 * Item catalog + assigned-item mutations.
 *
 * Reversible mutations carry the outbox operation id so a lost-response retry
 * cannot overwrite a later opposite action. The outbox uses PLURAL issue and
 * undo-issue; their singular forms reject already-applied state.
 *
 * Every mutation returns the attendee, and the pull's merge adopts it, so one
 * round trip both applies the change and refreshes the whole roster row.
 */

const SyncEventItemsDocument = graphql(`
  query SyncEventItems($eventId: ID!) {
    event(id: $eventId) {
      id
      items {
        id
        name
        category
        color
        icon
        appliesToMode
        assignmentScope
        status
        sortOrder
        updatedAt
        quantityLimitMode
        quantityLimit
        dates {
          id
        }
        dateLimits {
          eventDate {
            id
          }
          limit
        }
        targetGuestlists {
          id
        }
      }
    }
  }
`);

// `Event.items` requires strictly `item.view` — pulled only when the viewer has
// it, never as part of the event-scope query every role runs.
export const SyncEventItems = graphql.persisted<typeof SyncEventItemsDocument>(
  "SyncEventItems",
  SyncEventItemsDocument,
);

const SyncAssignItemDocument = graphql(
  `
  mutation SyncAssignItem(
    $attendeeId: ID!
    $input: AssignItemInput!
    $withItems: Boolean!
  ) {
    assignItem(attendeeId: $attendeeId, input: $input) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncAssignItem = graphql.persisted<typeof SyncAssignItemDocument>(
  "SyncAssignItem",
  SyncAssignItemDocument,
);

const SyncRemoveAssignedItemDocument = graphql(
  `
  mutation SyncRemoveAssignedItem($assignedItemId: ID!, $withItems: Boolean!) {
    removeAssignedItem(assignedItemId: $assignedItemId) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncRemoveAssignedItem = graphql.persisted<
  typeof SyncRemoveAssignedItemDocument
>("SyncRemoveAssignedItem", SyncRemoveAssignedItemDocument);

const SyncApproveAssignedItemsDocument = graphql(
  `
  mutation SyncApproveAssignedItems(
    $assignedItemIds: [ID!]!
    $clientOperationId: String
    $withItems: Boolean!
  ) {
    approveAssignedItems(
      assignedItemIds: $assignedItemIds
      clientOperationId: $clientOperationId
    ) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncApproveAssignedItems = graphql.persisted<
  typeof SyncApproveAssignedItemsDocument
>("SyncApproveAssignedItems", SyncApproveAssignedItemsDocument);

const SyncDeclineAssignedItemsDocument = graphql(
  `
  mutation SyncDeclineAssignedItems(
    $assignedItemIds: [ID!]!
    $clientOperationId: String
    $withItems: Boolean!
  ) {
    declineAssignedItems(
      assignedItemIds: $assignedItemIds
      clientOperationId: $clientOperationId
    ) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncDeclineAssignedItems = graphql.persisted<
  typeof SyncDeclineAssignedItemsDocument
>("SyncDeclineAssignedItems", SyncDeclineAssignedItemsDocument);

const SyncRevokeAssignedItemsDocument = graphql(
  `
  mutation SyncRevokeAssignedItems(
    $assignedItemIds: [ID!]!
    $clientOperationId: String
    $withItems: Boolean!
  ) {
    revokeAssignedItems(
      assignedItemIds: $assignedItemIds
      clientOperationId: $clientOperationId
    ) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncRevokeAssignedItems = graphql.persisted<
  typeof SyncRevokeAssignedItemsDocument
>("SyncRevokeAssignedItems", SyncRevokeAssignedItemsDocument);

const SyncIssueAssignedItemsDocument = graphql(
  `
  mutation SyncIssueAssignedItems(
    $assignedItemIds: [ID!]!
    $clientOperationId: String
    $withItems: Boolean!
  ) {
    issueAssignedItems(assignedItemIds: $assignedItemIds, clientOperationId: $clientOperationId) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncIssueAssignedItems = graphql.persisted<
  typeof SyncIssueAssignedItemsDocument
>("SyncIssueAssignedItems", SyncIssueAssignedItemsDocument);

const SyncUndoIssueAssignedItemsDocument = graphql(
  `
  mutation SyncUndoIssueAssignedItems(
    $assignedItemIds: [ID!]!
    $clientOperationId: String
    $withItems: Boolean!
  ) {
    undoIssueAssignedItems(assignedItemIds: $assignedItemIds, clientOperationId: $clientOperationId) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncUndoIssueAssignedItems = graphql.persisted<
  typeof SyncUndoIssueAssignedItemsDocument
>("SyncUndoIssueAssignedItems", SyncUndoIssueAssignedItemsDocument);
