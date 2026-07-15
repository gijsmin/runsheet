import { SyncAttendee } from "@/features/attendees/graphql/sync-operations";
import { graphql } from "@/graphql";

/**
 * Item catalog + assigned-item mutations.
 *
 * `assignItem` is the only one that isn't idempotent by construction, so it is
 * the only one carrying a clientOperationId. Approve/decline no-op at their
 * target status, and the PLURAL issue/undo-issue silently skip ineligible rows
 * — the SINGULAR forms reject a replay, so the outbox must never use them.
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
        dates {
          id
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
    $withItems: Boolean!
  ) {
    approveAssignedItems(assignedItemIds: $assignedItemIds) {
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
    $withItems: Boolean!
  ) {
    declineAssignedItems(assignedItemIds: $assignedItemIds) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncDeclineAssignedItems = graphql.persisted<
  typeof SyncDeclineAssignedItemsDocument
>("SyncDeclineAssignedItems", SyncDeclineAssignedItemsDocument);

const SyncIssueAssignedItemsDocument = graphql(
  `
  mutation SyncIssueAssignedItems(
    $assignedItemIds: [ID!]!
    $withItems: Boolean!
  ) {
    issueAssignedItems(assignedItemIds: $assignedItemIds) {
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
    $withItems: Boolean!
  ) {
    undoIssueAssignedItems(assignedItemIds: $assignedItemIds) {
      ...SyncAttendee
    }
  }
`,
  [SyncAttendee],
);

export const SyncUndoIssueAssignedItems = graphql.persisted<
  typeof SyncUndoIssueAssignedItemsDocument
>("SyncUndoIssueAssignedItems", SyncUndoIssueAssignedItemsDocument);
