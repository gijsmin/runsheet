import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

const UpdateTemplateMutationDocument = graphql(
  `
    mutation UpdateTemplate($templateId: ID!, $input: UpdateTemplateInput!) {
      updateTemplate(templateId: $templateId, input: $input) {
        ...TemplateFields
      }
    }
  `,
  [TemplateFieldsFragment],
);

export const UpdateTemplateMutation = graphql.persisted<
  typeof UpdateTemplateMutationDocument
>("UpdateTemplate", UpdateTemplateMutationDocument);
