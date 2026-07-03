import { TemplateAssignmentFieldsFragment } from "@/graphql/fragments/template-assignment";
import { graphql } from "@/lib/graphql";

/**
 * A non-null `input.templateId` assigns that template (USE_TEMPLATE);
 * omitting it disables the slot (opt-out).
 */
const SetTemplateAssignmentMutationDocument = graphql(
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

export const SetTemplateAssignmentMutation = graphql.persisted<
  typeof SetTemplateAssignmentMutationDocument
>("SetTemplateAssignment", SetTemplateAssignmentMutationDocument);
