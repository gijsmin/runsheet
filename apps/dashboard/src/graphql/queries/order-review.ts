import { graphql } from "@/lib/graphql";

/**
 * The order's attendee review rows (spec 0032 Attendees tab). Kept separate
 * from the order detail query because `Order.attendees` requires
 * attendee.view — callers pause this without the key.
 */
const OrderAttendeesQueryDocument = graphql(`
  query OrderAttendees($orderId: ID!) {
    order(id: $orderId) {
      id
      attendees {
        id
        displayId
        name
        email
        status
        reviewNote
        guestlist {
          id
          name
        }
      }
    }
  }
`);

export const OrderAttendeesQuery = graphql.persisted<
  typeof OrderAttendeesQueryDocument
>("OrderAttendees", OrderAttendeesQueryDocument);

/**
 * Both labeled item-request review queues (spec 0032 Items & services tab).
 * `Order.itemRequests` requires item.view — callers pause without the key.
 */
const OrderItemRequestsQueryDocument = graphql(`
  query OrderItemRequests($orderId: ID!) {
    order(id: $orderId) {
      id
      attendeeItemRequests: itemRequests(scope: ATTENDEE) {
        scope
        attendee {
          id
          displayId
          name
        }
        assignedItem {
          id
          status
          reviewNote
          eventDate {
            id
            name
            startsAt
          }
          item {
            id
            name
          }
        }
      }
      orderItemRequests: itemRequests(scope: ORDER) {
        scope
        assignedItem {
          id
          status
          reviewNote
          eventDate {
            id
            name
            startsAt
          }
          item {
            id
            name
          }
        }
      }
    }
  }
`);

export const OrderItemRequestsQuery = graphql.persisted<
  typeof OrderItemRequestsQueryDocument
>("OrderItemRequests", OrderItemRequestsQueryDocument);
