import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

export const WorkspaceSettingsFragment = graphql(
  `
    fragment WorkspaceSettings on Workspace {
      id
      name
      slug
      defaultTimezone
      defaultLocale
      startOfWeek
      deactivatedAt
      permissions
      logo {
        ...FileFields
      }
    }
  `,
  [FileFieldsFragment],
);
