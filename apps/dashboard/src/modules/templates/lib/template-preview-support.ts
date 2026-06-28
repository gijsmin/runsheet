import { getTemplateDefinition, type TemplateType } from "@runsheet/validation";

/**
 * Whether "preview as attendee" applies to a template type. Attendee-context
 * types (briefing page, attendee email) render against a selected attendee
 * through the production render path today; order-context types preview against a
 * partner order once order rendering ships. (Saved-state is a separate UI gate.)
 */
export const supportsAttendeePreview = (type: TemplateType): boolean =>
  getTemplateDefinition(type).context === "attendee";

/**
 * Whether "send to attendee" applies to a template type. Only `attendee_email`
 * can be rendered and queued for delivery today; `order_email` sending waits on
 * the order domain.
 */
export const supportsAttendeeEmailSend = (type: TemplateType): boolean =>
  type === "attendee_email";
