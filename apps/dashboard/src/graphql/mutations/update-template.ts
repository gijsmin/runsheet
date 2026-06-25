import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

export const UpdateTemplateMutation = graphql(
  `
    mutation UpdateTemplate($templateId: ID!, $input: UpdateTemplateInput!) {
      updateTemplate(templateId: $templateId, input: $input) {
        ...TemplateFields
      }
    }
  `,
  [TemplateFieldsFragment],
);
