import { throwApiError } from "@/core/errors/api-error";

/** Throws `INVALID_TIMEZONE` if `value` is not a valid IANA timezone identifier accepted by `Intl.DateTimeFormat`. */
export const assertValidWorkspaceTimezone = (value: string): void => {
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: value });
  } catch {
    throwApiError("INVALID_TIMEZONE", "Invalid timezone identifier", {
      path: ["defaultTimezone"],
    });
  }
};
