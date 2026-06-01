import type { AppError } from "@/lib/app-error";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;
const EMAIL_CHANGE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

export type VerifyEmailIntent = "verify" | "email_change";

export type VerifyEmailInitialState =
  | { kind: "ready"; shouldSubmit: true; token: string }
  | { kind: "invalid"; shouldSubmit: true; token: string }
  | { kind: "invalid"; shouldSubmit: false };

export type VerifyEmailResultState =
  | { kind: "loading" }
  | { kind: "success"; hasUser?: boolean }
  | { kind: "invalid" }
  | { kind: "rateLimited" }
  | { kind: "error" };

export type VerifyEmailCta =
  | { type: "link"; to: "/workspaces" | "/login" }
  | { type: "href"; href: "/workspaces?account=profile" }
  | { type: "button"; action: "retry" };

/**
 * Decides whether the route should submit the search token for the chosen
 * intent. Outward user-action links use 24 base64url characters.
 */
export const getVerifyEmailInitialState = (
  token: string | undefined,
  intent: VerifyEmailIntent = "verify",
): VerifyEmailInitialState => {
  if (!token) {
    return { kind: "invalid", shouldSubmit: false };
  }
  const pattern =
    intent === "email_change" ? EMAIL_CHANGE_TOKEN_PATTERN : TOKEN_PATTERN;
  return {
    kind: pattern.test(token) ? "ready" : "invalid",
    shouldSubmit: true,
    token,
  };
};

/** Maps mutation payload/error into stable landing-page states. */
export const getVerifyEmailResultState = (input: {
  payload?: { success: boolean; user?: { id: string } | null } | undefined;
  error?: AppError | null | undefined;
}): VerifyEmailResultState => {
  if (input.payload?.success) {
    return { kind: "success", hasUser: input.payload.user != null };
  }
  if (input.error?.code === "INVALID_INPUT") return { kind: "invalid" };
  if (input.error?.code === "RATE_LIMITED") return { kind: "rateLimited" };
  if (input.error) return { kind: "error" };
  return { kind: "loading" };
};

/**
 * Maps email-change confirm payload/error to a result state. Success is
 * detected from the presence of `user` (the only field projected on the
 * payload), because the server clears cookies and no other "success" flag
 * exists.
 */
export const getConfirmEmailChangeResultState = (input: {
  payload?: { user?: { id: string } | null } | undefined;
  error?: AppError | null | undefined;
}): VerifyEmailResultState => {
  if (input.payload?.user) return { kind: "success", hasUser: false };
  if (input.error?.code === "INVALID_INPUT") return { kind: "invalid" };
  if (input.error?.code === "EMAIL_ALREADY_IN_USE") return { kind: "invalid" };
  if (input.error?.code === "RATE_LIMITED") return { kind: "rateLimited" };
  if (input.error) return { kind: "error" };
  return { kind: "loading" };
};

/** Picks the primary CTA target for the current route state and auth status. */
export const getVerifyEmailCta = (
  state: VerifyEmailResultState,
  isSignedIn: boolean,
  intent: VerifyEmailIntent = "verify",
): VerifyEmailCta => {
  if (state.kind === "error") return { type: "button", action: "retry" };
  if (intent === "email_change" && state.kind === "success") {
    // Confirm revokes all sessions and clears cookies — always route to login.
    return { type: "link", to: "/login" };
  }
  if (state.kind === "success") {
    return isSignedIn
      ? { type: "link", to: "/workspaces" }
      : { type: "link", to: "/login" };
  }
  return isSignedIn
    ? { type: "href", href: "/workspaces?account=profile" }
    : { type: "link", to: "/login" };
};
