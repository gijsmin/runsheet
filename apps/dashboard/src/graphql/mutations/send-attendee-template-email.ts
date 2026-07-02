import { graphql } from "@/lib/graphql";

export const SendAttendeeTemplateEmailMutation = graphql(`
  mutation SendAttendeeTemplateEmail($templateId: ID!, $attendeeId: ID!) {
    sendAttendeeTemplateEmail(templateId: $templateId, attendeeId: $attendeeId) {
      status
      emailId
      message
    }
  }
`);
