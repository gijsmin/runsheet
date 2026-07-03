import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

const RestoreTemplateMutationDocument = graphql(
  `
    mutation RestoreTemplate($templateId: ID!) {
      restoreTemplate(templateId: $templateId) {
        ...TemplateFields
      }
    }
  `,
  [TemplateFieldsFragment],
);

export const RestoreTemplateMutation = graphql.persisted<
  typeof RestoreTemplateMutationDocument
>("RestoreTemplate", RestoreTemplateMutationDocument);
