import { env } from "@/app/config";
import {
  generateActionToken,
  hashActionToken,
  isActionTokenFormat,
} from "./action-token";

export const generateEmailChangeCancelToken = generateActionToken;

/** Keyed by `TOKEN_SECRET` (the shared app token secret). Cancel and confirm
 * tokens are kept apart by separate storage + lookup, not by a distinct key. */
export const hashEmailChangeCancelToken = (
  raw: string,
  secret = env.TOKEN_SECRET,
): string => hashActionToken(raw, secret);

export const isEmailChangeCancelTokenFormat = isActionTokenFormat;
