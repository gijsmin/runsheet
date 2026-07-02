import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

/** Workspace fields for the deactivate/restore flows. */
export const RestorableWorkspaceFieldsFragment = graphql(
  `
    fragment RestorableWorkspaceFields on Workspace {
      id
      name
      slug
      deactivatedAt
      deactivatedBy {
        id
        firstName
        lastName
        email
      }
      logo {
        ...FileFields
      }
    }
  `,
  [FileFieldsFragment],
);
