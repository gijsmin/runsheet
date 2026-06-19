import { DEV_DEFAULT_TOKEN_SECRET } from "@runsheet/auth/hashing";
import {
  type ConfigContext,
  type InferFields,
  optionalNonEmptyString,
  validateProductionSecret,
} from "@runsheet/config";

export const authFields = {
  TOKEN_SECRET: optionalNonEmptyString,
  EMAIL_CHANGE_CANCEL_TOKEN_SECRET: optionalNonEmptyString,
};

/** Auth/token secrets (dev fallbacks outside production). */
export function buildAuth(
  env: InferFields<typeof authFields>,
  ctx: ConfigContext,
) {
  validateProductionSecret(env.TOKEN_SECRET, "TOKEN_SECRET", ctx);
  validateProductionSecret(
    env.EMAIL_CHANGE_CANCEL_TOKEN_SECRET,
    "EMAIL_CHANGE_CANCEL_TOKEN_SECRET",
    ctx,
  );
  return {
    TOKEN_SECRET: env.TOKEN_SECRET ?? DEV_DEFAULT_TOKEN_SECRET,
    emailChangeCancelTokenSecret:
      env.EMAIL_CHANGE_CANCEL_TOKEN_SECRET ?? DEV_DEFAULT_TOKEN_SECRET,
  };
}
