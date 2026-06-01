import { graphql } from "@/lib/graphql";

/** Creates a workspace and returns the route fields needed after onboarding. */
export const CreateWorkspaceMutation = graphql(`
  mutation CreateWorkspace($input: CreateWorkspaceInput!) {
    createWorkspace(input: $input) {
      id
      name
      slug
    }
  }
`);
