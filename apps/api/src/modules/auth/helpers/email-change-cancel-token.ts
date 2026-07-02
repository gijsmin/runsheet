import { env } from "@/app/config";
import {
  generateActionToken,
  hashActionToken,
  isActionTokenFormat,
} from "./action-token";

export const generateEmailChangeCancelToken = generateActionToken;

/** Keyed by `EMAIL_CHANGE_CANCEL_TOKEN_SECRET`, deliberately independent from
 * `TOKEN_SECRET`, so cancel-token hashes never collide with confirm-token hashes. */
export const hashEmailChangeCancelToken = (
  raw: string,
  secret = env.emailChangeCancelTokenSecret,
): string => hashActionToken(raw, secret);

export const isEmailChangeCancelTokenFormat = isActionTokenFormat;
