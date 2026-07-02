import type { TranslationKey } from "@runsheet/i18n";
import { newPasswordSchema, z } from "@runsheet/validation";
import type { AppError } from "@/lib/app-error";

export type ForgotPasswordDraft = { email: string };
export type ResetPasswordDraft = {
  token: string | undefined;
  newPassword: string;
  confirmPassword: string;
};

type ValidationResult<T, Field extends string> =
  | ({ success: true } & T)
  | {
      success: false;
      field: Field;
      messageKey: TranslationKey;
    };

/** Validates forgot-password form state without React dependencies. */
export const validateForgotPasswordDraft = (
  draft: ForgotPasswordDraft,
): ValidationResult<{ email: string }, "email"> => {
  const parsed = z.string().trim().email().safeParse(draft.email);
  if (!parsed.success) {
    return {
      success: false,
      field: "email",
      messageKey: "auth.forgotPassword.invalidEmail",
    };
  }
  return { success: true, email: parsed.data };
};

/** Returns whether the user may resend after the local cooldown window. */
export const canResendForgotPassword = (
  sentAtMs: number | null,
  nowMs = Date.now(),
): { allowed: boolean; remainingSeconds: number } => {
  if (sentAtMs === null) return { allowed: true, remainingSeconds: 0 };
  const remainingMs = 60_000 - (nowMs - sentAtMs);
  if (remainingMs <= 0) return { allowed: true, remainingSeconds: 0 };
  return {
    allowed: false,
    remainingSeconds: Math.ceil(remainingMs / 1000),
  };
};

/** Validates reset-password form state without React dependencies. */
export const validateResetPasswordDraft = (
  draft: ResetPasswordDraft,
): ValidationResult<
  { token: string; newPassword: string },
  "token" | "newPassword" | "confirmPassword"
> => {
  const token = draft.token?.trim();
  if (!token) {
    return {
      success: false,
      field: "token",
      messageKey: "auth.resetPassword.errors.missingToken",
    };
  }
  if (!newPasswordSchema.safeParse(draft.newPassword).success) {
    return {
      success: false,
      field: "newPassword",
      messageKey: "auth.resetPassword.errors.passwordStrength",
    };
  }
  if (draft.newPassword !== draft.confirmPassword) {
    return {
      success: false,
      field: "confirmPassword",
      messageKey: "auth.resetPassword.passwordsMustMatch",
    };
  }
  return { success: true, token, newPassword: draft.newPassword };
};

/** Maps password-reset API errors to localized copy. */
export const mapPasswordResetError = (
  error: AppError | null | undefined,
): TranslationKey => {
  if (error?.code === "RATE_LIMITED") {
    return "auth.forgotPassword.errors.rateLimited";
  }
  if (error?.code === "INVALID_INPUT") {
    return "auth.resetPassword.errors.invalidLink";
  }
  return "errors.generic";
};
