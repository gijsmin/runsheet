import { graphql } from "@/lib/graphql";

/**
 * Removes the assignment row entirely, reverting the slot to "not set"
 * (inherits the less-specific resolution).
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
