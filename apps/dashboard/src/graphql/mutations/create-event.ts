import { graphql } from "@/lib/graphql";

const CreateEventMutationDocument = graphql(`
  mutation CreateEvent($workspaceId: ID!, $input: CreateEventInput!) {
    createEvent(workspaceId: $workspaceId, input: $input) {
      id
      slug
      status
      name
    }
  }
`);

export const CreateEventMutation = graphql.persisted<
  typeof CreateEventMutationDocument
>("CreateEvent", CreateEventMutationDocument);
