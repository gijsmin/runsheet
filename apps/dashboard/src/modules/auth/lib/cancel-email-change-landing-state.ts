import type { AppError } from "@/lib/app-error";

const CANCEL_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

export type CancelEmailChangeInitialState =
  | { kind: "ready"; shouldSubmit: true; token: string }
  | { kind: "invalid"; shouldSubmit: true; token: string }
  | { kind: "invalid"; shouldSubmit: false };

export type CancelEmailChangeResultState =
  | { kind: "loading" }
  | { kind: "success" }
  | { kind: "invalid" }
  | { kind: "rateLimited" }
  | { kind: "error" };

/** Decides whether the cancel-email-change landing should auto-submit. */
export const getCancelEmailChangeInitialState = (
  token: string | undefined,
): CancelEmailChangeInitialState => {
  if (!token) return { kind: "invalid", shouldSubmit: false };
  return {
    kind: CANCEL_TOKEN_PATTERN.test(token) ? "ready" : "invalid",
    shouldSubmit: true,
    token,
  };
};

/** Maps the public cancel mutation payload/error into landing-page states. */
export const getCancelEmailChangeResultState = (input: {
  payload?: { success: boolean } | undefined;
  error?: AppError | null | undefined;
}): CancelEmailChangeResultState => {
  if (input.payload?.success) return { kind: "success" };
  if (input.error?.code === "INVALID_INPUT") return { kind: "invalid" };
  if (input.error?.code === "RATE_LIMITED") return { kind: "rateLimited" };
  if (input.error) return { kind: "error" };
  return { kind: "loading" };
};
