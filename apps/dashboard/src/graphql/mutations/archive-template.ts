import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

export const ArchiveTemplateMutation = graphql(
  `
    mutation ArchiveTemplate($templateId: ID!) {
      archiveTemplate(templateId: $templateId) {
        ...TemplateFields
      }
    }
  `,
  [TemplateFieldsFragment],
);
