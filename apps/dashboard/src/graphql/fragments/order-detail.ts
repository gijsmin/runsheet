import { graphql } from "@/lib/graphql";

/**
 * Full order detail for the internal order surfaces (spec 0032): lifecycle,
 * configuration, contacts, guestlist access, allocations with counters, and
 * the derived badges/pending counters. The portal access key is never
 * projected on Order — the URL exists only in `revealOrderPortalLink`'s
 * one-time payload, which must never be selected here.
 */
export const OrderDetailFieldsFragment = graphql(`
  fragment OrderDetailFields on Order {
    id
    displayCode
    displayNumber
    status
    approvalMode
    deadlineAt
    maxAttendees
    allowEditsAfterSubmit
    instructions
    portalActive
    portalLastOpenedAt
    submittedAt
    approvedAt
    declinedAt
    closedAt
    changesRequestedMessage
    createdAt
    updatedAt
    partner {
      id
      name
      status
    }
    portalTemplate {
      id
      name
      type
      status
    }
    contacts {
      id
      partnerContactId
      recipientName
      recipientEmail
      isPrimary
      inviteSentAt
    }
    guestlistAccess {
      id
      name
      status
    }
    itemAllocations {
      id
      scope
      limit
      eventDate {
        id
        name
        startsAt
      }
      item {
        id
        name
        status
        assignmentScope
      }
      counters {
        requested
        pending
        approved
        remaining
      }
    }
    pendingCounts {
      pendingAttendees
      pendingAttendeeItems
      pendingOrderItems
      total
    }
    badges {
      pendingReview
      locked
      overdue
      portalOpened
      partiallyApproved
      hasDeclinedRows
      needsPartnerChanges
    }
  }
`);
