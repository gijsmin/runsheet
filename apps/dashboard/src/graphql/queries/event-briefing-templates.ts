import { graphql } from "@/lib/graphql";

export const EventBriefingTemplatesQuery = graphql(`
  query EventBriefingTemplates($workspaceSlug: String!, $eventSlug: String!) {
    eventBySlug(workspaceSlug: $workspaceSlug, eventSlug: $eventSlug) {
      id
      templates(filter: { type: BRIEFING_PAGE, status: ACTIVE }) {
        id
        name
      }
    }
  }
`);
