import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

const ArchiveTemplateMutationDocument = graphql(
  `
    mutation ArchiveTemplate($templateId: ID!) {
      archiveTemplate(templateId: $templateId) {
        ...TemplateFields
      }
    }
  `,
  [TemplateFieldsFragment],
);

export const ArchiveTemplateMutation = graphql.persisted<
  typeof ArchiveTemplateMutationDocument
>("ArchiveTemplate", ArchiveTemplateMutationDocument);
