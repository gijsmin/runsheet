import type { MailErrorCode, MailSendError } from "./provider.types";

const NETWORK_CODES = new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "ECONNREFUSED",
]);

const PERMANENT_CODES: ReadonlySet<MailErrorCode> = new Set([
  "PROVIDER_AUTH",
  "INVALID_RECIPIENT",
  "MESSAGE_TOO_LARGE",
]);

export const isTransientErrorCode = (code: MailErrorCode): boolean =>
  !PERMANENT_CODES.has(code);

type ClassifiableError = {
  status?: number;
  statusCode?: number;
  name?: string;
  code?: string;
  message?: string;
};

const isAbortLike = (err: ClassifiableError): boolean => {
  if (err.name === "AbortError") return true;
  if (err.code === "ABORT_ERR") return true;
  return false;
};

const pickStatus = (err: ClassifiableError): number | undefined =>
  err.status ?? err.statusCode;

/** Maps an unknown provider/transport error to a coarse `MailSendError`. */
export const classifyError = (err: unknown): MailSendError => {
  if (!err || typeof err !== "object") {
    return {
      code: "UNKNOWN",
      transient: true,
      redactedMessage: "Unknown error",
    };
  }
  const e = err as ClassifiableError;
  const status = pickStatus(e);

  if (status === 401 || status === 403) {
    return {
      code: "PROVIDER_AUTH",
      transient: false,
      redactedMessage: "Provider authentication failed",
      providerStatus: status,
    };
  }
  if (status === 429) {
    return {
      code: "PROVIDER_RATE_LIMIT",
      transient: true,
      redactedMessage: "Provider rate limit",
      providerStatus: status,
    };
  }
  if (status === 413) {
    return {
      code: "MESSAGE_TOO_LARGE",
      transient: false,
      redactedMessage: "Message exceeds provider size limit",
      providerStatus: status,
    };
  }
  if (typeof status === "number" && status >= 500 && status < 600) {
    return {
      code: "PROVIDER_5XX",
      transient: true,
      redactedMessage: "Provider server error",
      providerStatus: status,
    };
  }
  if (typeof status === "number" && status >= 400 && status < 500) {
    return {
      code: "INVALID_RECIPIENT",
      transient: false,
      redactedMessage: "Provider validation error",
      providerStatus: status,
    };
  }
  if (e.code && NETWORK_CODES.has(e.code)) {
    return {
      code: "NETWORK",
      transient: true,
      redactedMessage: "Network error",
    };
  }
  if (isAbortLike(e)) {
    return {
      code: "NETWORK",
      transient: true,
      redactedMessage: "Request aborted",
    };
  }
  if (e.name === "validation_error") {
    return {
      code: "INVALID_RECIPIENT",
      transient: false,
      redactedMessage: "Provider validation error",
    };
  }
  return {
    code: "UNKNOWN",
    transient: true,
    redactedMessage: "Unknown provider error",
  };
};
