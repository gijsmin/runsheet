import { z } from "zod";
import { emailSchema } from "./primitives";
import {
  outwardActionTokenSchema,
  trimmedNullableTimezoneSchema,
} from "./shared-fields";

const passwordHasLetter = /[A-Za-z]/;
const passwordHasDigit = /\d/;

/** Shared new-password rule: 8..128 chars, at least one letter and digit, and not whitespace-only. */
export const newPasswordSchema = z
  .string()
  .min(8)
  .max(128)
  .refine((value) => value.trim().length > 0, {
    message: "Password cannot be empty",
  })
  .refine((value) => passwordHasLetter.test(value), {
    message: "Password must include a letter",
  })
  .refine((value) => passwordHasDigit.test(value), {
    message: "Password must include a digit",
  });

export const currentPasswordSchema = z.string().min(1);
export const loginPasswordSchema = currentPasswordSchema;

export const registerInputSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
  firstName: z.string().min(1).max(120).optional(),
  lastName: z.string().min(1).max(120).optional(),
});

export type RegisterInput = z.infer<typeof registerInputSchema>;

/** Supported interface languages. GraphQL convention uses uppercase enum values. */
export const userLanguageSchema = z.enum(["EN"]);
export type UserLanguageInput = z.infer<typeof userLanguageSchema>;

/**
 * User-facing name field: trimmed; max 120 chars after trim; whitespace-only
 * and empty string coerce to `null`. Used by `updateMeInputSchema`.
 */
const trimmedNullableUserName = z
  .string()
  .trim()
  .max(120)
  .transform((value) => (value.length === 0 ? null : value))
  .nullable();

/**
 * Input for `updateMe`: omitted field = leave unchanged; `null` (or
 * whitespace-only string) = clear; otherwise trimmed value is persisted.
 * `language` cannot be cleared (column is `NOT NULL` in the database).
 */
export const updateMeInputSchema = z.object({
  firstName: trimmedNullableUserName.optional(),
  lastName: trimmedNullableUserName.optional(),
  language: userLanguageSchema.optional(),
  timezone: trimmedNullableTimezoneSchema.optional(),
});

export type UpdateMeInput = z.infer<typeof updateMeInputSchema>;

export const loginInputSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export type LoginInput = z.infer<typeof loginInputSchema>;

export const requestPasswordResetInputSchema = z.object({
  email: emailSchema,
});

export type RequestPasswordResetInput = z.infer<
  typeof requestPasswordResetInputSchema
>;

export const resetPasswordInputSchema = z.object({
  token: outwardActionTokenSchema,
  newPassword: newPasswordSchema,
});

export type ResetPasswordInput = z.infer<typeof resetPasswordInputSchema>;

export const changePasswordInputSchema = z
  .object({
    currentPassword: currentPasswordSchema,
    newPassword: newPasswordSchema,
  })
  .superRefine((value, ctx) => {
    if (value.currentPassword === value.newPassword) {
      ctx.addIssue({
        code: "custom",
        input: value.newPassword,
        path: ["newPassword"],
        message: "New password must differ from current password",
      });
    }
  });

export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;

/**
 * Optional device label sent by the mobile app at login. Non-authoritative
 * display metadata for the session list; trimmed, empty coerces to omitted.
 */
const deviceNameSchema = z.string().trim().min(1).max(120).optional();

/** Input for `POST /auth/mobile/login`: credentials plus an optional device label. */
export const mobileLoginInputSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
  deviceName: deviceNameSchema,
});

export type MobileLoginInput = z.infer<typeof mobileLoginInputSchema>;

/**
 * Input for `POST /auth/mobile/refresh`. The refresh token is the credential;
 * the session id binds the request to the session that issued it.
 */
export const mobileRefreshInputSchema = z.object({
  refreshToken: z.string().min(1).max(256),
  sessionId: z.uuid(),
});

export type MobileRefreshInput = z.infer<typeof mobileRefreshInputSchema>;
