import { newPasswordSchema } from "@runsheet/validation";
import { z } from "zod";
import type { AppError } from "@/lib/app-error";

export const resetPasswordFormSchema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;

/**
 * The API reports a consumed/expired/unknown token as INVALID_INPUT with
 * path ["token"] — that means "request a new link", not a form problem.
 */
export const isExpiredOrInvalidTokenError = (error: AppError): boolean =>
  error.code === "INVALID_INPUT" && error.path?.[0] === "token";
