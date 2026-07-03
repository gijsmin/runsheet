import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

const CreateTemplateMutationDocument = graphql(
  `
    mutation CreateTemplate($eventId: ID!, $input: CreateTemplateInput!) {
      createTemplate(eventId: $eventId, input: $input) {
        ...TemplateFields
      }
    }
  `,
  [TemplateFieldsFragment],
);

export const CreateTemplateMutation = graphql.persisted<
  typeof CreateTemplateMutationDocument
>("CreateTemplate", CreateTemplateMutationDocument);
