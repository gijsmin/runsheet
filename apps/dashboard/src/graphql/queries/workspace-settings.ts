import { WorkspaceSettingsFragment } from "@/graphql/fragments/workspace-settings";
import { graphql } from "@/lib/graphql";

/** Fetches the workspace settings record for the active workspace route. */
const WorkspaceSettingsQueryDocument = graphql(
  `
    query WorkspaceSettings($slug: String!) {
      workspaceBySlug(slug: $slug) {
        ...WorkspaceSettings
      }
    }
  `,
  [WorkspaceSettingsFragment],
);

export const WorkspaceSettingsQuery = graphql.persisted<
  typeof WorkspaceSettingsQueryDocument
>("WorkspaceSettings", WorkspaceSettingsQueryDocument);
