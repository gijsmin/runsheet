import { TemplateAssignmentFieldsFragment } from "@/graphql/fragments/template-assignment";
import { graphql } from "@/lib/graphql";

/**
 * Sets a briefing slot: a non-null `input.templateId` assigns that template
 * (USE_TEMPLATE); omitting `templateId` disables the slot (opt-out). Callers pass
 * `templateType: BRIEFING_PAGE` and the target `guestlistId`.
 */
export const SetTemplateAssignmentMutation = graphql(
  `
    mutation SetTemplateAssignment(
      $eventId: ID!
      $input: SetTemplateAssignmentInput!
    ) {
      setTemplateAssignment(eventId: $eventId, input: $input) {
        ...TemplateAssignmentFields
      }
    }
  `,
  [TemplateAssignmentFieldsFragment],
);
