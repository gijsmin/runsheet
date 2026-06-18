import type { TranslationKey } from "@runsheet/i18n";
import { type AppError, getAppErrorDetailCode } from "@/lib/app-error";

/**
 * Maps a backend error code (and optional path) to an `account.*`
 * i18n key. Pure helper — does not touch React or `useTranslation`.
 */

export const ACCOUNT_FIELD_ERROR_KEYS = {
  firstName: "account.errors.nameTooLong",
  lastName: "account.errors.nameTooLong",
  timezone: "account.errors.timezoneInvalid",
} as const;

export const ACCOUNT_FALLBACK_ERROR_KEY = "account.errors.generic";

export const mapAccountError = (
  error: AppError | null | undefined,
): AccountErrorKey => {
  if (!error) return ACCOUNT_FALLBACK_ERROR_KEY;
  if (error.code === "INVALID_INPUT") {
    const fieldName = error.path?.[0];
    if (fieldName && fieldName in ACCOUNT_FIELD_ERROR_KEYS) {
      return ACCOUNT_FIELD_ERROR_KEYS[
        fieldName as keyof typeof ACCOUNT_FIELD_ERROR_KEYS
      ];
    }
  }
  return ACCOUNT_FALLBACK_ERROR_KEY;
};

export type AccountErrorKey =
  | (typeof ACCOUNT_FIELD_ERROR_KEYS)[keyof typeof ACCOUNT_FIELD_ERROR_KEYS]
  | typeof ACCOUNT_FALLBACK_ERROR_KEY;

export type EmailChangeRequestErrorMapping = {
  field: "newEmail" | "root";
  messageKey: TranslationKey;
};

/**
 * Maps `requestEmailChange` errors to a field-or-root placement plus an
 * i18n key. Backend uses `EMAIL_ALREADY_IN_USE` (not `EMAIL_TAKEN`) — keep
 * the wire-code branching identical to `invite-error-map.ts`.
 */
export const mapRequestEmailChangeError = (
  error: AppError | null | undefined,
): EmailChangeRequestErrorMapping => {
  if (!error) {
    return {
      field: "root",
      messageKey: "account.profile.email.change.errors.generic",
    };
  }
  if (error.code === "EMAIL_ALREADY_IN_USE") {
    return {
      field: "newEmail",
      messageKey: "account.profile.email.change.errors.emailTaken",
    };
  }
  if (error.code === "RATE_LIMITED") {
    return {
      field: "root",
      messageKey: "account.profile.email.change.errors.rateLimited",
    };
  }
  if (error.code === "INVALID_INPUT") {
    const fieldName = error.path?.[0];
    if (fieldName === "newEmail") {
      const isSameAsCurrent =
        getAppErrorDetailCode(error) === "EMAIL_UNCHANGED";
      return {
        field: "newEmail",
        messageKey: isSameAsCurrent
          ? "account.profile.email.change.errors.sameAsCurrent"
          : "account.profile.email.change.errors.invalidEmail",
      };
    }
  }
  if (error.code === "UNAUTHENTICATED") {
    return {
      field: "root",
      messageKey: "account.profile.email.change.errors.unauthenticated",
    };
  }
  return {
    field: "root",
    messageKey: "account.profile.email.change.errors.generic",
  };
};

/** Maps `cancelEmailChange` errors to a single i18n key. */
export const mapCancelEmailChangeError = (
  error: AppError | null | undefined,
): TranslationKey => {
  if (!error) return "account.profile.email.change.errors.cancelGeneric";
  if (error.code === "RATE_LIMITED") {
    return "account.profile.email.change.errors.rateLimited";
  }
  return "account.profile.email.change.errors.cancelGeneric";
};
