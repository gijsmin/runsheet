import {
  type ConfigContext,
  type InferFields,
  optionalNonEmptyString,
  requireAllInProduction,
} from "@runsheet/config";
import {
  GOOGLE_OAUTH_AVATAR_FETCH_TIMEOUT_MS,
  GOOGLE_OAUTH_STATE_TTL_SECONDS,
} from "@/modules/auth/constants";
import { isLoopbackHostname } from "./url";

const DEV_DEFAULT_GOOGLE_CLIENT_ID = "dev-google-client-id";
const DEV_DEFAULT_GOOGLE_CLIENT_SECRET = "dev-google-client-secret";
const DEV_DEFAULT_GOOGLE_OAUTH_REDIRECT_URI =
  "http://localhost:3000/auth/oauth/google/callback";

export const googleOAuthFields = {
  GOOGLE_CLIENT_ID: optionalNonEmptyString,
  GOOGLE_CLIENT_SECRET: optionalNonEmptyString,
  GOOGLE_OAUTH_REDIRECT_URI: optionalNonEmptyString,
};

type GoogleOAuthEnv = InferFields<typeof googleOAuthFields>;

const getOAuthRedirectUriError = (
  value: string,
  isProduction: boolean,
): string | null => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "GOOGLE_OAUTH_REDIRECT_URI must be an absolute URL";
  }

  const isLocalhost = isLoopbackHostname(url.hostname);
  if (isProduction && (url.protocol !== "https:" || isLocalhost)) {
    return "GOOGLE_OAUTH_REDIRECT_URI must use https in production and must not use a loopback host";
  }
  if (url.protocol === "https:" || (url.protocol === "http:" && isLocalhost)) {
    return null;
  }

  return "GOOGLE_OAUTH_REDIRECT_URI must use https, except localhost development URLs";
};

const validateGoogleOAuthEnv = (
  env: GoogleOAuthEnv,
  ctx: ConfigContext,
): void => {
  requireAllInProduction(
    ctx,
    [
      ["GOOGLE_CLIENT_ID", env.GOOGLE_CLIENT_ID],
      ["GOOGLE_CLIENT_SECRET", env.GOOGLE_CLIENT_SECRET],
      ["GOOGLE_OAUTH_REDIRECT_URI", env.GOOGLE_OAUTH_REDIRECT_URI],
    ],
    (key) => `${key} must be set in production`,
  );

  const redirectUri =
    env.GOOGLE_OAUTH_REDIRECT_URI ?? DEV_DEFAULT_GOOGLE_OAUTH_REDIRECT_URI;
  const redirectError = getOAuthRedirectUriError(redirectUri, ctx.isProduction);
  if (redirectError) {
    ctx.addIssue(redirectError, "GOOGLE_OAUTH_REDIRECT_URI");
  }
};

/** Google OAuth / social sign-in config (dev fallbacks outside production). */
export function buildGoogleOAuth(
  env: GoogleOAuthEnv,
  ctx: ConfigContext,
  opts: { tokenSecret: string },
) {
  validateGoogleOAuthEnv(env, ctx);
  return {
    googleOAuth: {
      clientId: env.GOOGLE_CLIENT_ID ?? DEV_DEFAULT_GOOGLE_CLIENT_ID,
      clientSecret:
        env.GOOGLE_CLIENT_SECRET ?? DEV_DEFAULT_GOOGLE_CLIENT_SECRET,
      redirectUri:
        env.GOOGLE_OAUTH_REDIRECT_URI ?? DEV_DEFAULT_GOOGLE_OAUTH_REDIRECT_URI,
      stateSecret: opts.tokenSecret,
      stateTtlSeconds: GOOGLE_OAUTH_STATE_TTL_SECONDS,
      avatarFetchTimeoutMs: GOOGLE_OAUTH_AVATAR_FETCH_TIMEOUT_MS,
    },
  };
}
