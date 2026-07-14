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

const SyncEventChangesDocument = graphql(
  `
  query SyncEventChanges(
    $eventId: ID!
    $after: String
    $first: Int!
    $withItems: Boolean!
  ) {
    mobileEventChanges(eventId: $eventId, after: $after, first: $first) {
      edges {
        cursor
        node {
          ...SyncAttendee
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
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
      attendeeCount
      dates {
        id
        startsAt
        endsAt
        name
        isShowDay
      }
    }
    guestlists(eventId: $eventId) {
      id
      name
      slug
      codePrefix
      color
      status
      sortOrder
      customFields {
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

export const SyncEventScope = graphql.persisted<typeof SyncEventScopeDocument>(
  "SyncEventScope",
  SyncEventScopeDocument,
);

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
