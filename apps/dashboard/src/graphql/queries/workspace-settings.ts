import { WorkspaceSettingsFragment } from "@/graphql/fragments/workspace-settings";
import { graphql } from "@/lib/graphql";

/** Fetches the workspace settings record for the active workspace route. */
export const WorkspaceSettingsQuery = graphql(
  `
    query WorkspaceSettings($slug: String!) {
      workspaceBySlug(slug: $slug) {
        ...WorkspaceSettings
      }
    }
  `,
  [WorkspaceSettingsFragment],
);
