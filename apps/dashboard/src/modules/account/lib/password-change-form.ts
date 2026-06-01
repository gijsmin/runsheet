import type { TranslationKey } from "@runsheet/i18n";
import { newPasswordSchema } from "@runsheet/validation";
import type { AppError } from "@/lib/app-error";

export type ChangePasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  signOutOtherSessions: boolean;
};

export type ChangePasswordField = keyof ChangePasswordValues | "root";

export type ChangePasswordValidation =
  | { success: true }
  | {
      success: false;
      field: ChangePasswordField;
      messageKey: TranslationKey;
    };

export const defaultChangePasswordValues = (): ChangePasswordValues => ({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
  signOutOtherSessions: true,
});

/** Validates change-password form state without React dependencies. */
export const validateChangePasswordDraft = (
  values: ChangePasswordValues,
): ChangePasswordValidation => {
  if (values.currentPassword.length === 0) {
    return {
      success: false,
      field: "currentPassword",
      messageKey: "account.password.errors.currentRequired",
    };
  }
  if (!newPasswordSchema.safeParse(values.newPassword).success) {
    return {
      success: false,
      field: "newPassword",
      messageKey: "account.password.errors.passwordStrength",
    };
  }
  if (values.currentPassword === values.newPassword) {
    return {
      success: false,
      field: "newPassword",
      messageKey: "account.password.errors.samePassword",
    };
  }
  if (values.newPassword !== values.confirmPassword) {
    return {
      success: false,
      field: "confirmPassword",
      messageKey: "account.password.errors.confirmMismatch",
    };
  }
  return { success: true };
};

/** Converts validated form values into the GraphQL mutation input. */
export const buildChangePasswordInput = (
  values: ChangePasswordValues,
): {
  currentPassword: string;
  newPassword: string;
  signOutOtherSessions: boolean;
} => ({
  currentPassword: values.currentPassword,
  newPassword: values.newPassword,
  signOutOtherSessions: values.signOutOtherSessions,
});

/** Maps change-password API errors to form placement and copy. */
export const mapChangePasswordError = (
  error: AppError | null | undefined,
): { field: ChangePasswordField; messageKey: TranslationKey } => {
  if (error?.code === "INVALID_CREDENTIALS") {
    return {
      field: "currentPassword",
      messageKey: "account.password.errors.currentIncorrect",
    };
  }
  if (error?.code === "INVALID_INPUT") {
    if (error.path?.[0] === "newPassword") {
      return {
        field: "newPassword",
        messageKey: "account.password.errors.samePassword",
      };
    }
    return {
      field: "root",
      messageKey: "account.password.errors.noPasswordIdentity",
    };
  }
  if (error?.code === "RATE_LIMITED") {
    return {
      field: "root",
      messageKey: "errors.rateLimited",
    };
  }
  return {
    field: "root",
    messageKey: "account.password.errors.generic",
  };
};
