import { graphql } from "@/lib/graphql";

/**
 * Order list-row fields (spec 0032): identity, lifecycle status, the derived
 * badges + pending counters that drive the list chips, and the allocation ids
 * for the "N allocations" summary. The access key is never projected.
 */
export const OrderRowFieldsFragment = graphql(`
  fragment OrderRowFields on Order {
    id
    displayCode
    displayNumber
    status
    deadlineAt
    partner {
      id
      name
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
    itemAllocations {
      id
    }
    updatedAt
  }
`);
