import { graphql } from "@/lib/graphql";

/** Render + queue an attendee_email template for one attendee (internal, spec 0031). */
export const SendAttendeeTemplateEmailMutation = graphql(`
  mutation SendAttendeeTemplateEmail($templateId: ID!, $attendeeId: ID!) {
    sendAttendeeTemplateEmail(templateId: $templateId, attendeeId: $attendeeId) {
      status
      emailId
      message
    }
  }
`);
