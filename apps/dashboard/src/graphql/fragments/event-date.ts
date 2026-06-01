import { graphql } from "@/lib/graphql";

/** Reusable event-date fields for event list and detail surfaces. */
export const EventDateFieldsFragment = graphql(`
  fragment EventDateFields on EventDate {
    id
    startsAt
    endsAt
    name
    isShowDay
  }
`);
