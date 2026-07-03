import { graphql } from "@/lib/graphql";

const LeaveWorkspaceMutationDocument = graphql(`
  mutation LeaveWorkspace($workspaceId: ID!) {
    leaveWorkspace(workspaceId: $workspaceId) {
      success
    }
  }
`);

export const LeaveWorkspaceMutation = graphql.persisted<
  typeof LeaveWorkspaceMutationDocument
>("LeaveWorkspace", LeaveWorkspaceMutationDocument);
