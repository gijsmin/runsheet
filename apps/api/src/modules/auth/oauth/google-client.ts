import { Google } from "arctic";
import { env } from "@/app/config";

const GOOGLE_SCOPES = ["openid", "email", "profile"];

const googleClient = (): Google => {
  return new Google(
    env.googleOAuth.clientId,
    env.googleOAuth.clientSecret,
    env.googleOAuth.redirectUri,
  );
};

export const createGoogleAuthorizationUrl = (args: {
  state: string;
  nonce: string;
  pkceVerifier: string;
}): URL => {
  const url = googleClient().createAuthorizationURL(
    args.state,
    args.pkceVerifier,
    GOOGLE_SCOPES,
  );
  url.searchParams.set("nonce", args.nonce);
  return url;
};

export const exchangeGoogleAuthorizationCode = async (args: {
  code: string;
  pkceVerifier: string;
}): Promise<string> => {
  const tokens = await googleClient().validateAuthorizationCode(
    args.code,
    args.pkceVerifier,
  );
  return tokens.idToken();
};
