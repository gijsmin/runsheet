import { graphql } from "@/lib/graphql";

export const CreateEventMutation = graphql(`
  mutation CreateEvent($workspaceId: ID!, $input: CreateEventInput!) {
    createEvent(workspaceId: $workspaceId, input: $input) {
      id
      slug
      status
      name
    }
  }
`);
