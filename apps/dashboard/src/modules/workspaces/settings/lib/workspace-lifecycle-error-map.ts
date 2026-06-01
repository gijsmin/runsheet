import type { TranslationKey } from "@runsheet/i18n";
import type { AppError } from "@/lib/app-error";

export const mapDeactivateWorkspaceError = (
  error: AppError | null,
): TranslationKey => {
  switch (error?.code) {
    case "FORBIDDEN":
    case "NOT_FOUND":
      return "workspaceSettings.dangerZone.deactivate.errors.unavailable";
    case "INVALID_INPUT":
      return "workspaceSettings.dangerZone.deactivate.errors.invalidInput";
    default:
      return "workspaceSettings.dangerZone.deactivate.errors.generic";
  }
};

export const isDeactivateWorkspaceSuccessError = (
  error: AppError | null,
): boolean => error?.code === "WORKSPACE_ALREADY_DEACTIVATED";

export const mapRestoreWorkspaceError = (
  error: AppError | null,
): TranslationKey => {
  switch (error?.code) {
    case "FORBIDDEN":
    case "NOT_FOUND":
      return "workspaces.closed.errors.notFound";
    default:
      return "workspaces.closed.errors.generic";
  }
};

export const isRestoreWorkspaceSuccessError = (
  error: AppError | null,
): boolean => error?.code === "WORKSPACE_NOT_DEACTIVATED";
