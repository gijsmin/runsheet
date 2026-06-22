import { TemplateFieldsFragment } from "@/graphql/fragments/template";
import { graphql } from "@/lib/graphql";

export const EventTemplatesQuery = graphql(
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
