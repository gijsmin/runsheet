import { graphql } from "@/lib/graphql";

/** Creates an active event with its initial dates, guestlists, and optional items. */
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
