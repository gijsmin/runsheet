import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

export const RestoreTemplateMutation = graphql(
  `
    mutation RestoreTemplate($templateId: ID!) {
      restoreTemplate(templateId: $templateId) {
        ...TemplateFields
      }
    }
  `,
  [TemplateFieldsFragment],
);
