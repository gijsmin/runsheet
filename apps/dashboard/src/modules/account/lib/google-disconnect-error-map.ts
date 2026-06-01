import type { TranslationKey } from "@runsheet/i18n";
import type { AppError } from "@/lib/app-error";

export const mapGoogleDisconnectError = (
  error: AppError | null,
): TranslationKey => {
  switch (error?.code) {
    case "LAST_IDENTITY_PROTECTION":
      return "account.google.errors.lastIdentity";
    case "LAST_OWNER_NO_PASSWORD":
      return "account.google.errors.lastOwnerNoPassword";
    case "UNAUTHENTICATED":
      return "errors.unauthenticated";
    default:
      return "account.google.errors.generic";
  }
};
