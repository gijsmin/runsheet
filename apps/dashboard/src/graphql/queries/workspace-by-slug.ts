import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

/** Fetches the active workspace boundary data for a route slug. */
const WorkspaceBySlugQueryDocument = graphql(
  `
    query WorkspaceBySlug($slug: String!) {
      workspaceBySlug(slug: $slug) {
        id
        name
        slug
        defaultTimezone
        deactivatedAt
        deactivatedBy {
          id
          firstName
          lastName
          email
        }
        role {
          id
          name
          scope
          isSystem
          key
        }
        permissions
        logo {
          ...FileFields
        }
      }
    }
  `,
  [FileFieldsFragment],
);

export const WorkspaceBySlugQuery = graphql.persisted<
  typeof WorkspaceBySlugQueryDocument
>("WorkspaceBySlug", WorkspaceBySlugQueryDocument);
