import type { TranslationKey } from "@runsheet/i18n";
import type { AppError } from "@/lib/app-error";

export const mapSessionError = (
  error: AppError | null | undefined,
): TranslationKey => {
  switch (error?.code) {
    case "NOT_FOUND":
      return "account.sessions.errors.notFound";
    case "UNAUTHENTICATED":
      return "account.sessions.errors.unauthenticated";
    case "INVALID_INPUT":
      return "account.sessions.errors.invalidSession";
    case "RATE_LIMITED":
      return "errors.rateLimited";
    default:
      return "account.sessions.errors.generic";
  }
};
