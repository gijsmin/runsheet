import type { TranslationKey } from "@runsheet/i18n";
import { type AppError, getAppErrorDetailCode } from "@/lib/app-error";

type MemberError =
  | Partial<Pick<AppError, "code" | "details">>
  | null
  | undefined;

export const mapRoleChangeError = (error: MemberError): TranslationKey => {
  const detailCode = getAppErrorDetailCode(error);
  if (detailCode === "LAST_OWNER_PROTECTED") {
    return "members.errors.lastOwnerProtected";
  }
  if (detailCode === "OWNER_TARGET_PROTECTED") {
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

export const mapRemoveMemberError = (error: MemberError): TranslationKey => {
  const detailCode = getAppErrorDetailCode(error);
  if (detailCode === "LAST_OWNER_PROTECTED") {
    return "members.errors.lastOwnerProtected";
  }
  if (detailCode === "OWNER_TARGET_PROTECTED") {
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

export const mapLeaveWorkspaceError = (error: MemberError): TranslationKey => {
  if (getAppErrorDetailCode(error) === "LAST_OWNER_PROTECTED") {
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
  error: MemberError,
): TranslationKey => {
  switch (getAppErrorDetailCode(error)) {
    case "OWNER_TARGET_PROTECTED":
      return "members.errors.ownerTargetProtected";
    case "TARGET_ALREADY_OWNER":
      return "members.errors.transferOwnership.targetAlreadyOwner";
    case "SELF_TRANSFER_TARGET":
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

export const mapEventAccessError = (error: MemberError): TranslationKey => {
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
