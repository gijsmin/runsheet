import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { FileFieldsFragment } from "@/graphql/fragments/file";
import { graphql } from "@/lib/graphql";

/** Fetches the active event boundary data for an event-scoped route shell. */
const EventBySlugQueryDocument = graphql(
  `
    query EventBySlug($workspaceSlug: String!, $eventSlug: String!) {
      eventBySlug(workspaceSlug: $workspaceSlug, eventSlug: $eventSlug) {
        id
        slug
        name
        status
        scheduleState
        timezone
        description
        location
        permissions
        dates {
          ...EventDateFields
        }
        image {
          ...FileFields
        }
      }
    }
  `,
  [EventDateFieldsFragment, FileFieldsFragment],
);

export const EventBySlugQuery = graphql.persisted<
  typeof EventBySlugQueryDocument
>("EventBySlug", EventBySlugQueryDocument);
