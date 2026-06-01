export {
  buildDashboardUrl,
  buildEmailChangeCancelUrl,
  buildEmailChangeConfirmUrl,
  buildEmailVerifyUrl,
  buildInviteUrl,
  buildPasswordResetUrl,
  buildSupportUrl,
} from "./build-url";
export {
  MAIL_BACKOFF_BASE_MS,
  MAIL_BACKOFF_MAX_MS,
  MAIL_CANCELLED_BODY_RETENTION_MS,
  MAIL_FAILED_BODY_RETENTION_MS,
  MAIL_FORGOT_PASSWORD_COLLAPSE_SECONDS,
  MAIL_MAX_ATTEMPTS,
  MAIL_STALE_QUEUED_DAYS,
  MAIL_WORKER_CONCURRENCY,
  MAIL_WORKER_LEASE_SECONDS,
  MAIL_WORKER_POLL_INTERVAL_MS,
} from "./constants";
export { definitions } from "./definitions";
export { formatDateTime, formatRelativeDuration } from "./format";
export { previewData } from "./preview/preview-data";
export {
  type CaptureProvider,
  type CaptureProviderOptions,
  type CreateMailProviderOptions,
  classifyError,
  createCaptureProvider,
  createMailProvider,
  createResendProvider,
  isTransientErrorCode,
  type MailErrorCode,
  type MailProvider,
  type MailProviderKind,
  type MailSendError,
  type MailSendInput,
  type MailSendResult,
  type ResendProviderOptions,
} from "./provider";
export { buildRecipientHash } from "./redaction";
export {
  registry,
  TEMPLATE_KEYS,
  type TemplateRegistry,
} from "./registry";
export { EmailRenderError, renderEmail } from "./render";
export {
  type EmailInput,
  type EmailInputFor,
  emailInputSchema,
  parseEmailInput,
  type TemplateInput,
} from "./schemas";
export {
  formatTemplateKey,
  isTemplateKey,
  type ParsedTemplateKey,
  parseTemplateKey,
  type TemplateNamespace,
} from "./template-key";
export type {
  RenderedEmail,
  TemplateCriticality,
  TemplateDefinition,
  TemplateEntry,
  TemplateKey,
} from "./types";
