import { graphql } from "@/lib/graphql";

const SendAttendeeTemplateEmailMutationDocument = graphql(`
  mutation SendAttendeeTemplateEmail($templateId: ID!, $attendeeId: ID!) {
    sendAttendeeTemplateEmail(templateId: $templateId, attendeeId: $attendeeId) {
      status
      emailId
      message
    }
  }
`);

export const SendAttendeeTemplateEmailMutation = graphql.persisted<
  typeof SendAttendeeTemplateEmailMutationDocument
>("SendAttendeeTemplateEmail", SendAttendeeTemplateEmailMutationDocument);
