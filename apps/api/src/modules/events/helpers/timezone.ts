import { ApiError } from "@/core/errors/api-error";

declare const supportedTimezoneBrand: unique symbol;

export type SupportedTimezone = string & {
  readonly [supportedTimezoneBrand]: true;
};

/** Returns true when the timezone string is supported by the current runtime. */
const isSupportedTimezone = (timezone: string): boolean => {
  try {
    if (typeof Intl.supportedValuesOf === "function") {
      return Intl.supportedValuesOf("timeZone").includes(timezone);
    }
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
};

/** Throws `INVALID_INPUT` when the timezone is not supported by the current runtime. */
export function assertSupportedTimezone(
  timezone: string,
): asserts timezone is SupportedTimezone {
  if (!isSupportedTimezone(timezone)) {
    throw new ApiError("INVALID_INPUT", "Unsupported timezone", {
      details: { timezone },
    });
  }
}
