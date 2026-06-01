import type { TranslationKey } from "@runsheet/i18n";
import type { AppError } from "@/lib/app-error";

/** Maps event-membership failures to focused Settings → Members copy. */
export const mapEventMembershipSettingsError = (
  error: Pick<AppError, "code" | "message"> | null | undefined,
): TranslationKey => {
  if (error?.message === "Event membership already exists") {
    return "events.settings.memberships.errors.duplicate";
  }
  if (error?.message === "Workspace member is not active") {
    return "events.settings.memberships.errors.inactiveMember";
  }
  if (error?.message === "Event is archived") {
    return "events.settings.memberships.errors.archived";
  }

  switch (error?.code) {
    case "CONFLICT":
      return "events.settings.memberships.errors.duplicate";
    case "FORBIDDEN":
      return "events.settings.memberships.errors.permissionDenied";
    case "INVALID_INPUT":
      return "events.settings.memberships.errors.invalidRole";
    case "NETWORK_ERROR":
      return "events.settings.memberships.errors.network";
    case "NOT_FOUND":
      return "events.settings.memberships.errors.notFound";
    default:
      return "events.settings.memberships.errors.generic";
  }
};
