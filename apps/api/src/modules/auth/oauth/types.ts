const OAUTH_INTENTS = ["sign_in", "link", "invitation_accept"] as const;

export type OAuthIntent = (typeof OAUTH_INTENTS)[number];

export type GoogleIdentityClaims = {
  sub: string;
  email: string;
  emailVerified: boolean;
  nonce: string;
  picture: string | null;
};

export type OAuthCookiePayload = {
  state: string;
  nonce: string;
  pkceVerifier: string;
  expiresAt: string;
};

export type OAuthFailureReason =
  | "disabled"
  | "invalid_request"
  | "provider_error"
  | "missing_cookie"
  | "malformed_cookie"
  | "state_mismatch"
  | "state_not_found"
  | "token_exchange_failed"
  | "id_token_invalid"
  | "flow_rejected"
  | "rate_limited"
  | "unexpected";

export const isOAuthIntent = (value: unknown): value is OAuthIntent =>
  typeof value === "string" &&
  (OAUTH_INTENTS as readonly string[]).includes(value);
