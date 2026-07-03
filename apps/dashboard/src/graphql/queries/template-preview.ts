import { graphql } from "@/lib/graphql";

/** Internal "preview as attendee" for a briefing-page or attendee-email template (spec 0031). */
const TemplatePreviewQueryDocument = graphql(`
  query TemplatePreview($templateId: ID!, $attendeeId: ID!) {
    templatePreview(templateId: $templateId, attendeeId: $attendeeId) {
      status
      message
      model
      subject
    }
  }
`);

export const TemplatePreviewQuery = graphql.persisted<
  typeof TemplatePreviewQueryDocument
>("TemplatePreview", TemplatePreviewQueryDocument);
