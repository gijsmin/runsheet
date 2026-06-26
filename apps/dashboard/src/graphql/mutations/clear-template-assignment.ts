import { graphql } from "@/lib/graphql";

/**
 * Removes a briefing slot row entirely, reverting the guestlist to "not set"
 * (inherits the less-specific resolution). Callers pass `templateType:
 * BRIEFING_PAGE` and the target `guestlistId`.
 */
export const ClearTemplateAssignmentMutation = graphql(`
  mutation ClearTemplateAssignment(
    $eventId: ID!
    $templateType: TemplateType!
    $guestlistId: ID
  ) {
    clearTemplateAssignment(
      eventId: $eventId
      templateType: $templateType
      guestlistId: $guestlistId
    )
  }
`);
