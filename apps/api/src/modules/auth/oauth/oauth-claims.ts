import { ApiError } from "@/core/errors/api-error";
import type { GoogleIdentityClaims } from "./types";

export const assertGoogleEmailVerified = (
  claims: GoogleIdentityClaims,
): void => {
  if (!claims.emailVerified) {
    throw new ApiError(
      "GOOGLE_EMAIL_UNVERIFIED",
      "Google email must be verified",
    );
  }
};
