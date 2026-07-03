import { graphql } from "@/lib/graphql";

const CreateWorkspaceMutationDocument = graphql(`
  mutation CreateWorkspace($input: CreateWorkspaceInput!) {
    createWorkspace(input: $input) {
      id
      name
      slug
    }
  }
`);

export const CreateWorkspaceMutation = graphql.persisted<
  typeof CreateWorkspaceMutationDocument
>("CreateWorkspace", CreateWorkspaceMutationDocument);
