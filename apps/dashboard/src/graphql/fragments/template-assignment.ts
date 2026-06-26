import { graphql } from "@/lib/graphql";

/**
 * A single briefing-slot assignment row. `mode` is USE_TEMPLATE (with a non-null
 * `template`) or DISABLED (opt-out, `template` null). `guestlist` is null for an
 * event-level slot; 0038A only renders guestlist-level slots.
 */
export const TemplateAssignmentFieldsFragment = graphql(`
  fragment TemplateAssignmentFields on TemplateAssignment {
    id
    mode
    templateType
    guestlist {
      id
      name
    }
    template {
      id
      name
      status
    }
  }
`);
