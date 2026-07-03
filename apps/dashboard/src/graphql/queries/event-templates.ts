import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

const EventTemplatesQueryDocument = graphql(
  `
    query EventTemplates(
      $workspaceSlug: String!
      $eventSlug: String!
      $templatesFilter: TemplatesFilter
    ) {
      eventBySlug(workspaceSlug: $workspaceSlug, eventSlug: $eventSlug) {
        id
        slug
        name
        status
        permissions
        templates(filter: $templatesFilter) {
          ...TemplateFields
        }
      }
    }
  `,
  [TemplateFieldsFragment],
);

export const EventTemplatesQuery = graphql.persisted<
  typeof EventTemplatesQueryDocument
>("EventTemplates", EventTemplatesQueryDocument);
