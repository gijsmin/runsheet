import { TemplateAssignmentFieldsFragment } from "@/graphql/fragments/template-assignment";
import { graphql } from "@/lib/graphql";

/**
 * Everything the briefing-assignment matrix needs in one round-trip, keyed by
 * `eventId`: the event's guestlists (one matrix row each), the existing
 * briefing-slot assignments, and the active briefing_page templates offered in
 * the per-row Select. `templateType` is always BRIEFING_PAGE for 0038A.
 */
const BriefingAssignmentsQueryDocument = graphql(
  `
    query BriefingAssignments($eventId: ID!) {
      guestlists(eventId: $eventId) {
        id
        name
        sortOrder
      }
      templateAssignments(eventId: $eventId, templateType: BRIEFING_PAGE) {
        ...TemplateAssignmentFields
      }
      event(id: $eventId) {
        id
        templates(filter: { type: BRIEFING_PAGE, status: ACTIVE }) {
          id
          name
        }
      }
    }
  `,
  [TemplateAssignmentFieldsFragment],
);

export const BriefingAssignmentsQuery = graphql.persisted<
  typeof BriefingAssignmentsQueryDocument
>("BriefingAssignments", BriefingAssignmentsQueryDocument);
