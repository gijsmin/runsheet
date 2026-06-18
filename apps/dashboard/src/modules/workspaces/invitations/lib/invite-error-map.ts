import type { TranslationKey } from "@runsheet/i18n";
import type { AppError } from "@/lib/app-error";

export type InviteErrorClassification = {
  level: "row" | "form";
  key: TranslationKey;
  /**
   * The grant the backend rejected, when it surfaces `details.{eventId,roleId}`.
   * Lets callers place a row error on the offending draft row instead of the
   * last one. Absent for form-level errors or when the server omits the grant.
   */
  targetGrant?: { eventId: string; roleId: string };
};

type InviteErrorLike = Pick<AppError, "code" | "message"> & {
  details?: AppError["details"];
};

const extractTargetGrant = (
  error: InviteErrorLike,
): { eventId: string; roleId: string } | undefined => {
  const eventId = error.details?.eventId;
  const roleId = error.details?.roleId;
  return typeof eventId === "string" && typeof roleId === "string"
    ? { eventId, roleId }
    : undefined;
};

const messageMatches = (
  message: string | null | undefined,
  needle: string,
): boolean =>
  typeof message === "string" &&
  message.toLowerCase().includes(needle.toLowerCase());

/**
 * Classifies a server error from `inviteWorkspaceMember` into a row-level
 * event-grant message or a form-level invite message, with the matching
 * localization key. Event-grant codes always classify as `row`; structural
 * email/role errors and toast fallbacks classify as `form`.
 */
const classifyInviteErrorKind = (
  error: InviteErrorLike | null | undefined,
): InviteErrorClassification => {
  if (!error) return { level: "form", key: "members.errors.generic" };

  if (error.code === "INVALID_INPUT") {
    if (messageMatches(error.message, "Duplicate event grant")) {
      return { level: "row", key: "members.eventAccess.errors.duplicate" };
    }
    if (
      messageMatches(error.message, "Event belongs to a different workspace")
    ) {
      return {
        level: "row",
        key: "members.eventAccess.errors.eventWrongWorkspace",
      };
    }
    if (messageMatches(error.message, "Event is archived")) {
      return { level: "row", key: "members.eventAccess.errors.eventArchived" };
    }
    if (
      messageMatches(error.message, "Role is not available") ||
      messageMatches(error.message, "Role scope is not event") ||
      messageMatches(error.message, "Role belongs to a different workspace")
    ) {
      return { level: "row", key: "members.eventAccess.errors.roleInvalid" };
    }
    return { level: "form", key: "members.invite.errors.invalid" };
  }

  if (error.code === "NOT_FOUND") {
    if (messageMatches(error.message, "Event not found")) {
      return { level: "row", key: "members.eventAccess.errors.eventNotFound" };
    }
    return { level: "form", key: "members.errors.generic" };
  }

  if (error.code === "FORBIDDEN") {
    // Per-event permission denial flows through `requireEventPermission` and
    // surfaces `details.permission = "event.members.manage"`. Workspace-level
    // FORBIDDEN (e.g. `workspace.members.invite`) stays form-level.
    if (error.details?.permission === "event.members.manage") {
      return {
        level: "row",
        key: "members.eventAccess.errors.permissionDenied",
      };
    }
    return { level: "form", key: "members.errors.permissionDenied" };
  }

  if (error.code === "EMAIL_ALREADY_IN_USE" || error.code === "CONFLICT") {
    return { level: "form", key: "members.invite.errors.alreadyMember" };
  }

  return { level: "form", key: "members.errors.generic" };
};

/**
 * Classifies a server error from `inviteWorkspaceMember` and, for row-level
 * grant errors, attaches the offending `targetGrant` (when the server surfaces
 * `details.{eventId,roleId}`) so callers can place the error on the right row.
 */
export const classifyInviteError = (
  error: InviteErrorLike | null | undefined,
): InviteErrorClassification => {
  const base = classifyInviteErrorKind(error);
  if (base.level !== "row" || !error) return base;
  const targetGrant = extractTargetGrant(error);
  return targetGrant ? { ...base, targetGrant } : base;
};

/**
 * Back-compat wrapper used by the legacy invite dialog flow that needs only a
 * translation key. New call sites should prefer `classifyInviteError` so they
 * can surface row-level errors next to the offending event-grant row.
 */
export const mapInviteError = (
  error: Pick<AppError, "code" | "message"> | null | undefined,
): TranslationKey => classifyInviteError(error).key;

/**
 * Maps a `revokeWorkspaceInvitation` failure to a localized `members.*` key.
 * Code-keyed (no message matching) so backend copy edits cannot change it.
 */
export const mapRevokeInvitationError = (
  error: Pick<AppError, "code"> | null | undefined,
): TranslationKey => {
  switch (error?.code) {
    case "FORBIDDEN":
      return "members.errors.permissionDenied";
    case "INVITATION_NOT_FOUND":
    case "INVITATION_REVOKED":
    case "INVITATION_EXPIRED":
    case "NOT_FOUND":
      return "members.errors.invitationNotFound";
    default:
      return "members.errors.generic";
  }
};
