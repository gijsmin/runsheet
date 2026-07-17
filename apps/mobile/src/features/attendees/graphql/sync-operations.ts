import { graphql } from "@/graphql";

/**
 * Sync-layer documents. Selections mirror the SQLite schema exactly — the
 * pull stores every field it fetches, nothing more. `Sync*` names keep the
 * merged persisted-operations manifest collision-free with the dashboard.
 *
 * `assignedItems` is requested behind `$withItems`: the server *throws* on
 * that field for a viewer holding neither `item.view` nor `item.assign`, and a
 * thrown field would null the edge and fail the entire roster sync. Every
 * operation spreading this fragment therefore declares the variable.
 */

export const SyncAttendee = graphql(`
  fragment SyncAttendee on Attendee {
    id
    version
    deletedAt
    displayNumber
    displayId
    name
    email
    status
    source
    createdAt
    updatedAt
    guestlist {
      id
    }
    eventDates {
      id
    }
    customFieldValues {
      customField {
        id
      }
      value
    }
    assignedItems @include(if: $withItems) {
      id
      status
      issuedAt
      createdAt
      eventDate {
        id
      }
      item {
        id
        name
        category
        color
      }
    }
    checkIns {
      id
      checkedInAt
      eventDate {
        id
      }
      checkedInBy {
        firstName
        lastName
      }
    }
  }
`);

// Remarks and related attendees ride the PULL only (same throw-without-
// permission contract as assignedItems, hence their own @include flags).
// They are deliberately NOT part of the shared SyncAttendee fragment: every
// push document spreads that fragment, and read-only children have nothing to
// say in a mutation ack — the next pull carries them.
const SyncEventChangesDocument = graphql(
  `
  query SyncEventChanges(
    $eventId: ID!
    $after: String
    $first: Int!
    $withItems: Boolean!
    $withRemarks: Boolean!
    $withRelated: Boolean!
  ) {
    mobileEventChanges(eventId: $eventId, after: $after, first: $first) {
      edges {
        cursor
        node {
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
          relatedAttendees @include(if: $withRelated) {
            relationType
            attendee {
              id
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      resumeCursor
      serverTime
    }
  }
`,
  [SyncAttendee],
);

export const SyncEventChanges = graphql.persisted<
  typeof SyncEventChangesDocument
>("SyncEventChanges", SyncEventChangesDocument);

const SyncEventScopeDocument = graphql(`
  query SyncEventScope($eventId: ID!) {
    event(id: $eventId) {
      id
      slug
      name
      timezone
      status
      scheduleState
      permissions
      updatedAt
      dates {
        id
        startsAt
        endsAt
        name
        isShowDay
      }
    }
  }
`);

export const SyncEventScope = graphql.persisted<typeof SyncEventScopeDocument>(
  "SyncEventScope",
  SyncEventScopeDocument,
);

const SyncEventDetailsDocument = graphql(`
  query SyncEventDetails(
    $eventId: ID!
    $withAttendees: Boolean!
    $withGuestlists: Boolean!
    $withCustomFields: Boolean!
  ) {
    event(id: $eventId) {
      attendeeCount @include(if: $withAttendees)
    }
    guestlists(eventId: $eventId) @include(if: $withGuestlists) {
      id
      name
      slug
      codePrefix
      color
      status
      sortOrder
      customFields @include(if: $withCustomFields) {
        id
        label
        key
        type
        required
        options
        sortOrder
        status
      }
    }
  }
`);

export const SyncEventDetails = graphql.persisted<
  typeof SyncEventDetailsDocument
>("SyncEventDetails", SyncEventDetailsDocument);

const SyncEventsOverviewDocument = graphql(`
  query SyncEventsOverview(
    $workspaceSlug: String!
    $after: String
    $first: Int!
  ) {
    events(workspaceSlug: $workspaceSlug, after: $after, first: $first) {
      edges {
        node {
          id
          slug
          name
          timezone
          status
          scheduleState
          permissions
          updatedAt
          dates {
            startsAt
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`);

export const SyncEventsOverview = graphql.persisted<
  typeof SyncEventsOverviewDocument
>("SyncEventsOverview", SyncEventsOverviewDocument);

const WorkspacePermissionsDocument = graphql(`
  query WorkspacePermissions($slug: String!) {
    workspaceBySlug(slug: $slug) {
      id
      permissions
    }
  }
`);

export const WorkspacePermissions = graphql.persisted<
  typeof WorkspacePermissionsDocument
>("WorkspacePermissions", WorkspacePermissionsDocument);
