import type { TranslationKey } from "@runsheet/i18n";
import type { AppError } from "@/lib/app-error";

const LAST_OWNER_MESSAGE =
  "A workspace must always have at least one active Owner.";
const OWNER_TARGET_MESSAGE = "Only Owner can manage Owner memberships";
const OWNER_TARGET_MESSAGE_WITH_PERIOD =
  "Only Owner can manage Owner memberships.";
const TARGET_ALREADY_OWNER_MESSAGE = "Member is already the Owner.";
const SELF_TRANSFER_TARGET_MESSAGE = "Cannot transfer ownership to yourself.";

export const mapRoleChangeError = (
  error: Pick<AppError, "code" | "message"> | null | undefined,
): TranslationKey => {
  if (error?.message === LAST_OWNER_MESSAGE) {
    return "members.errors.lastOwnerProtected";
  }
  if (error?.message === OWNER_TARGET_MESSAGE) {
    return "members.errors.ownerTargetProtected";
  }
  switch (error?.code) {
    case "FORBIDDEN":
      return "members.errors.permissionDenied";
    case "INVALID_INPUT":
      return "members.errors.roleInvalid";
    case "NOT_FOUND":
      return "members.errors.memberNotFound";
    default:
      return "members.errors.generic";
  }
};

export const mapRemoveMemberError = (
  error: Pick<AppError, "code" | "message"> | null | undefined,
): TranslationKey => {
  if (error?.message === LAST_OWNER_MESSAGE) {
    return "members.errors.lastOwnerProtected";
  }
  if (error?.message === OWNER_TARGET_MESSAGE) {
    return "members.errors.ownerTargetProtected";
  }
  switch (error?.code) {
    case "FORBIDDEN":
      return "members.errors.permissionDenied";
    case "NOT_FOUND":
      return "members.errors.memberNotFound";
    default:
      return "members.errors.generic";
  }
};

export const mapLeaveWorkspaceError = (
  error: Pick<AppError, "code" | "message"> | null | undefined,
): TranslationKey => {
  if (error?.message === LAST_OWNER_MESSAGE) {
    return "members.errors.lastOwnerProtected";
  }
  switch (error?.code) {
    case "FORBIDDEN":
      return "members.errors.permissionDenied";
    case "NOT_FOUND":
      return "members.errors.memberNotFound";
    default:
      return "members.errors.generic";
  }
};

export const mapTransferOwnershipError = (
  error: Pick<AppError, "code" | "message"> | null | undefined,
): TranslationKey => {
  if (
    error?.message === OWNER_TARGET_MESSAGE ||
    error?.message === OWNER_TARGET_MESSAGE_WITH_PERIOD
  ) {
    return "members.errors.ownerTargetProtected";
  }
  if (error?.message === TARGET_ALREADY_OWNER_MESSAGE) {
    return "members.errors.transferOwnership.targetAlreadyOwner";
  }
  if (error?.message === SELF_TRANSFER_TARGET_MESSAGE) {
    return "members.errors.transferOwnership.selfTarget";
  }
  switch (error?.code) {
    case "FORBIDDEN":
      return "members.errors.permissionDenied";
    case "NOT_FOUND":
      return "members.errors.memberNotFound";
    case "INVALID_INPUT":
      return "members.errors.roleInvalid";
    default:
      return "members.errors.generic";
  }
};

export const mapEventAccessError = (
  error: Pick<AppError, "code" | "message"> | null | undefined,
): TranslationKey => {
  switch (error?.code) {
    case "FORBIDDEN":
      return "members.eventAccess.errors.permissionDenied";
    case "INVALID_INPUT":
      return "members.eventAccess.errors.roleInvalid";
    case "NOT_FOUND":
      return "members.eventAccess.errors.eventNotFound";
    default:
      return "members.errors.generic";
  }
};
