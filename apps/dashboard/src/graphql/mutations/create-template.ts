import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

export const CreateTemplateMutation = graphql(
  `
    mutation CreateTemplate($eventId: ID!, $input: CreateTemplateInput!) {
      createTemplate(eventId: $eventId, input: $input) {
        ...TemplateFields
      }
    }
  `,
  [TemplateFieldsFragment],
);
