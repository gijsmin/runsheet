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
 * Whether "preview as order" applies to a template type (spec 0032): the
 * order-context portal page renders against a selected partner order.
 */
export const supportsOrderPreview = (type: TemplateType): boolean =>
  type === "order_page";

/**
 * Whether "send to attendee" applies to a template type.
 */
export const supportsAttendeeEmailSend = (type: TemplateType): boolean =>
  type === "attendee_email";
